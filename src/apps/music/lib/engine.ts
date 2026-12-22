import * as Tone from "tone"

import { DRUM_FILES, SAMPLE_SETS, sampleSetOf, type Instrument } from "@/apps/music/lib/instruments"
import {
  METER, STEPS_PER_QUARTER, chordLength, stepsPerBar, totalSteps, type Drum, type Loop, type Track,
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

type SamplerTrack = "chords" | "melody"

/**
 * The looper's sound: samplers for every instrument, the drum kit, a metronome, and the transport
 * that plays the loop round and round. Each track plays through its own volume; the chords have their
 * own piano, so the piano as melody instrument keeps its own volume. Framework-free; the React app owns
 * it and calls `dispose()`.
 */
export class LoopEngine {
  private samplers = new Map<`${SamplerTrack}:${keyof typeof SAMPLE_SETS}`, Tone.Sampler>()
  private channels = new Map<Track, Tone.Volume>()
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

  private channel(track: Track): Tone.Volume {
    let channel = this.channels.get(track)
    if (!channel) {
      channel = new Tone.Volume().toDestination()
      this.channels.set(track, channel)
    }
    return channel
  }

  /** The chords always play the piano; the melody plays the chosen instrument. */
  private sampler(track: SamplerTrack, instrument: Instrument = "piano"): Tone.Sampler {
    const set = sampleSetOf(instrument)
    const key = `${track}:${set}` as const
    let sampler = this.samplers.get(key)
    if (!sampler) {
      const { baseUrl, urls, release } = SAMPLE_SETS[set]
      sampler = new Tone.Sampler({ urls, baseUrl, release }).connect(this.channel(track))
      this.samplers.set(key, sampler)
    }
    return sampler
  }

  private kit(): Tone.Players {
    if (!this.drums) {
      const urls = Object.fromEntries(Object.entries(DRUM_FILES).map(([drum, file]) => [drum, `${file}.m4a`]))
      this.drums = new Tone.Players({ urls, baseUrl: "/music-assets/drums/", volume: -4 }).connect(this.channel("rhythm"))
    }
    return this.drums
  }

  /** Starts loading an instrument's samples before its first note. */
  preload(instrument: Instrument | "drums") {
    if (instrument === "drums") this.kit()
    else this.sampler("melody", instrument)
    this.sampler("chords")
  }

  /** A track's loudness from 0 (silent) to 1 (full). */
  setVolume(track: Track, volume: number) {
    this.channel(track).volume.value = volume <= 0 ? -Infinity : Tone.gainToDb(volume)
  }

  private wake() {
    if (Tone.getContext().state !== "running") void Tone.start()
  }

  noteOn(instrument: Instrument, midi: number) {
    this.wake()
    const sampler = this.sampler("melody", instrument)
    if (sampler.loaded) sampler.triggerAttack(midiNote(midi))
  }

  noteOff(instrument: Instrument, midi: number) {
    const sampler = this.sampler("melody", instrument)
    if (sampler.loaded) sampler.triggerRelease(midiNote(midi))
  }

  chordOn(chord: ChordIndex) {
    this.wake()
    const piano = this.sampler("chords")
    if (piano.loaded) piano.triggerAttack(chordVoicing(chord, this.host.keyRoot()).map(midiNote), undefined, CHORD_VELOCITY)
  }

  chordOff(chord: ChordIndex) {
    const piano = this.sampler("chords")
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

  /** The loop's length in steps, as ticks: independent of Tone's own time signature. */
  setLength(steps: number) {
    const transport = Tone.getTransport()
    transport.loopEnd = `${steps * (transport.PPQ / STEPS_PER_QUARTER)}i`
  }

  get playing() {
    return this.repeatId !== null
  }

  /** Plays the loop from its start, optionally after one bar of metronome clicks in its time signature. */
  async play(bpm: number, countIn: boolean) {
    await Tone.start()
    this.stop()
    const transport = Tone.getTransport()
    const loop = this.host.loop()
    transport.bpm.value = bpm
    transport.loop = true
    transport.loopStart = 0
    this.setLength(totalSteps(loop))
    transport.position = 0
    this.repeatId = transport.scheduleRepeat((time) => this.tick(time), "16n", 0)

    let startAt = Tone.now() + 0.05
    if (countIn) {
      const { beats, stepsPerBeat } = METER[loop.meter]
      const beat = (60 / bpm / STEPS_PER_QUARTER) * stepsPerBeat
      for (let i = 0; i < beats; i++) {
        this.metronomeClick(i === 0, startAt + i * beat)
      }
      startAt += beats * beat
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
    const total = totalSteps(this.host.loop())
    return ((transport.ticks / (transport.PPQ / STEPS_PER_QUARTER)) % total + total) % total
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
    const total = totalSteps(loop)
    const stepSeconds = 60 / transport.bpm.value / STEPS_PER_QUARTER
    const step = Math.round(transport.getTicksAtTime(time) / (transport.PPQ / STEPS_PER_QUARTER)) % total

    if (this.host.metronome() && step % METER[loop.meter].stepsPerBeat === 0) {
      this.metronomeClick(step % stepsPerBar(loop.meter) === 0, time)
    }

    if (!this.host.muted("chords")) {
      const chord = loop.chords.find((c) => c.step === step)
      if (chord && !this.skipped("chords", step, chord.chord)) {
        const piano = this.sampler("chords")
        const notes = chordVoicing(chord.chord, this.host.keyRoot()).map(midiNote)
        if (piano.loaded) piano.triggerAttackRelease(notes, chordLength(loop.chords, step, total) * stepSeconds, time, CHORD_VELOCITY)
      }
    }
    if (!this.host.muted("melody")) {
      const sampler = this.sampler("melody", this.host.instrument())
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
    for (const channel of this.channels.values()) channel.dispose()
    this.channels.clear()
    const context = Tone.getContext()
    if (context instanceof Tone.Context) void context.close()
  }
}
