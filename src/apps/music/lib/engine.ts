import * as Tone from "tone"

import { DRUM_FILES, SAMPLE_SETS, sampleSetOf, type Instrument } from "@/apps/music/lib/instruments"
import {
  BEATS_PER_BAR, STEPS_PER_BEAT, chordLength, totalSteps, type Drum, type Loop, type Track,
} from "@/apps/music/lib/loop"
import { chordVoicing, type ChordIndex } from "@/apps/music/lib/theory"

/** What the engine reads from the app while it plays: always the latest loop and settings. */
export interface EngineHost {
  loop(): Loop
  keyRoot(): number
  instrument(): Instrument
  muted(track: Track): boolean
  metronome(): boolean
  /** The step that just sounded, for the playhead's chord; null when stopped. */
  onStep(step: number | null): void
}

const midiNote = (midi: number) => Tone.Frequency(midi, "midi").toNote()
const CHORD_VELOCITY = 0.55

/**
 * The looper's sound: samplers for every instrument, the drum kit, a metronome, and the transport
 * that plays the loop round and round. Framework-free; the React app owns it and calls `dispose()`.
 */
export class LoopEngine {
  private samplers = new Map<keyof typeof SAMPLE_SETS, Tone.Sampler>()
  private drums: Tone.Players | null = null
  private click: Tone.Synth | null = null
  private repeatId: number | null = null
  /** Events recorded just ahead of the playhead: played live already, so skipped once by the scheduler. */
  private skipOnce = new Set<string>()
  private readonly host: EngineHost

  constructor(host: EngineHost) {
    this.host = host
    // A previous visit of the app closed its context: start with a fresh one.
    if (Tone.getContext().state === "closed") Tone.setContext(new Tone.Context())
  }

  private sampler(instrument: Instrument | "piano"): Tone.Sampler {
    const set = sampleSetOf(instrument)
    let sampler = this.samplers.get(set)
    if (!sampler) {
      const { baseUrl, urls, release } = SAMPLE_SETS[set]
      sampler = new Tone.Sampler({ urls, baseUrl, release }).toDestination()
      this.samplers.set(set, sampler)
    }
    return sampler
  }

  private kit(): Tone.Players {
    if (!this.drums) {
      const urls = Object.fromEntries(Object.entries(DRUM_FILES).map(([drum, file]) => [drum, `${file}.m4a`]))
      this.drums = new Tone.Players({ urls, baseUrl: "/music-assets/drums/", volume: -4 }).toDestination()
    }
    return this.drums
  }

  /** Starts loading an instrument's samples before its first note. */
  preload(instrument: Instrument | "drums") {
    if (instrument === "drums") this.kit()
    else this.sampler(instrument)
    this.sampler("piano")
  }

  private wake() {
    if (Tone.getContext().state !== "running") void Tone.start()
  }

  noteOn(instrument: Instrument, midi: number) {
    this.wake()
    const sampler = this.sampler(instrument)
    if (sampler.loaded) sampler.triggerAttack(midiNote(midi))
  }

  noteOff(instrument: Instrument, midi: number) {
    const sampler = this.sampler(instrument)
    if (sampler.loaded) sampler.triggerRelease(midiNote(midi))
  }

  chordOn(chord: ChordIndex) {
    this.wake()
    const piano = this.sampler("piano")
    if (piano.loaded) piano.triggerAttack(chordVoicing(chord, this.host.keyRoot()).map(midiNote), undefined, CHORD_VELOCITY)
  }

  chordOff(chord: ChordIndex) {
    const piano = this.sampler("piano")
    if (piano.loaded) piano.triggerRelease(chordVoicing(chord, this.host.keyRoot()).map(midiNote))
  }

  hit(drum: Drum, time?: number) {
    this.wake()
    const kit = this.kit()
    if (!kit.loaded) return
    const player = kit.player(drum)
    player.playbackRate = drum === "floorTom" ? 0.75 : 1
    player.start(time)
  }

  setTempo(bpm: number) {
    Tone.getTransport().bpm.value = bpm
  }

  setBars(bars: Loop["bars"]) {
    Tone.getTransport().loopEnd = `${bars}m`
  }

  get playing() {
    return this.repeatId !== null
  }

  /** Plays the loop from its start, optionally after one bar of metronome clicks. */
  async play(bpm: number, countIn: boolean) {
    await Tone.start()
    this.stop()
    const transport = Tone.getTransport()
    transport.bpm.value = bpm
    transport.loop = true
    transport.loopStart = 0
    transport.loopEnd = `${this.host.loop().bars}m`
    transport.position = 0
    this.repeatId = transport.scheduleRepeat((time) => this.tick(time), "16n", 0)

    let startAt = Tone.now() + 0.05
    if (countIn) {
      const beat = 60 / bpm
      for (let i = 0; i < BEATS_PER_BAR; i++) {
        this.metronomeClick(i === 0, startAt + i * beat)
      }
      startAt += BEATS_PER_BAR * beat
    }
    transport.start(startAt)
  }

  stop() {
    const transport = Tone.getTransport()
    transport.stop()
    if (this.repeatId !== null) transport.clear(this.repeatId)
    this.repeatId = null
    this.skipOnce.clear()
    for (const sampler of this.samplers.values()) sampler.releaseAll()
    this.host.onStep(null)
  }

  /** The playhead in steps (0 to the loop's length), or null while stopped or counting in. */
  position(): number | null {
    const transport = Tone.getTransport()
    if (this.repeatId === null || transport.state !== "started") return null
    const total = totalSteps(this.host.loop().bars)
    return ((transport.ticks / (transport.PPQ / STEPS_PER_BEAT)) % total + total) % total
  }

  /** Marks an event recorded ahead of the playhead, so the scheduler does not play it a second time. */
  skipNext(track: Track, step: number, detail: number | string) {
    this.skipOnce.add(`${track}:${step}:${detail}`)
  }

  private skipped(track: Track, step: number, detail: number | string) {
    return this.skipOnce.delete(`${track}:${step}:${detail}`)
  }

  private metronomeClick(accent: boolean, time: number) {
    this.click ??= new Tone.Synth({
      oscillator: { type: "triangle" },
      envelope: { attack: 0.001, decay: 0.05, sustain: 0, release: 0.02 },
      volume: -8,
    }).toDestination()
    this.click.triggerAttackRelease(accent ? "C6" : "G5", 0.03, time)
  }

  private tick(time: number) {
    const transport = Tone.getTransport()
    const loop = this.host.loop()
    const total = totalSteps(loop.bars)
    const stepSeconds = 60 / transport.bpm.value / STEPS_PER_BEAT
    const step = Math.round(transport.getTicksAtTime(time) / (transport.PPQ / STEPS_PER_BEAT)) % total

    if (this.host.metronome() && step % STEPS_PER_BEAT === 0) this.metronomeClick(step % (STEPS_PER_BEAT * BEATS_PER_BAR) === 0, time)

    if (!this.host.muted("chords")) {
      const chord = loop.chords.find((c) => c.step === step)
      if (chord && !this.skipped("chords", step, chord.chord)) {
        const piano = this.sampler("piano")
        const notes = chordVoicing(chord.chord, this.host.keyRoot()).map(midiNote)
        if (piano.loaded) piano.triggerAttackRelease(notes, chordLength(loop.chords, step, total) * stepSeconds, time, CHORD_VELOCITY)
      }
    }
    if (!this.host.muted("melody")) {
      const sampler = this.sampler(this.host.instrument())
      for (const note of loop.melody) {
        if (note.step !== step || this.skipped("melody", step, note.midi) || !sampler.loaded) continue
        sampler.triggerAttackRelease(midiNote(note.midi), note.length * stepSeconds, time)
      }
    }
    if (!this.host.muted("rhythm")) {
      for (const hit of loop.rhythm) if (hit.step === step && !this.skipped("rhythm", step, hit.drum)) this.hit(hit.drum, time)
    }
    Tone.getDraw().schedule(() => this.host.onStep(step), time)
  }

  /** Stops the loop, frees all samples and closes the AudioContext (the app is leaving). */
  dispose() {
    this.stop()
    Tone.getTransport().cancel()
    for (const sampler of this.samplers.values()) sampler.dispose()
    this.samplers.clear()
    this.drums?.dispose()
    this.click?.dispose()
    const context = Tone.getContext()
    if (context instanceof Tone.Context) void context.close()
  }
}
