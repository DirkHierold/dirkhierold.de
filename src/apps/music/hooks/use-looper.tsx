import { createContext, useContext, useEffect, useState, type ReactNode } from "react"

import { LoopEngine } from "@/apps/music/lib/engine"
import { METER, TRACKS, quantize, totalSteps, type Drum, type Track } from "@/apps/music/lib/loop"
import type { ChordIndex } from "@/apps/music/lib/theory"
import { useMusic } from "@/apps/music/store"

/** Everything the instruments and the transport can do: play live, and record while the loop runs. */
export class Looper {
  readonly engine: LoopEngine
  private held = new Map<number, number>()

  constructor() {
    this.engine = new LoopEngine({
      loop: () => useMusic.getState().loop,
      keyRoot: () => useMusic.getState().keyRoot,
      instrument: () => useMusic.getState().instrument,
      muted: (track) => useMusic.getState().muted[track],
      metronome: () => useMusic.getState().metronome,
      onStep: (step) => useMusic.getState().setPlayStep(step),
    })
  }

  /** The step a live event lands on, or null when nothing is recorded now. */
  private recordStep(track: Track, grid: number, detail: number | string): { position: number; step: number } | null {
    const state = useMusic.getState()
    const position = this.engine.position()
    if (!state.isRecording || position === null) return null
    const total = totalSteps(state.loop)
    const step = quantize(position, grid, total)
    // Rounded forward: the scheduler reaches that step in a moment, but the note sounds already.
    if (step !== Math.floor(position) % total) this.engine.skipNext(track, step, detail)
    return { position, step }
  }

  chordDown(chord: ChordIndex) {
    this.engine.chordOn(chord)
    const state = useMusic.getState()
    state.playedChord(chord)
    const at = this.recordStep("chords", METER[state.loop.meter].stepsPerBeat, chord)
    if (at) state.recordChord(at.position, chord)
  }

  chordUp(chord: ChordIndex) {
    this.engine.chordOff(chord)
  }

  noteDown(midi: number) {
    this.engine.noteOn(useMusic.getState().instrument, midi)
    const at = this.recordStep("melody", 1, midi)
    if (at) this.held.set(midi, at.position)
  }

  noteUp(midi: number) {
    const state = useMusic.getState()
    this.engine.noteOff(state.instrument, midi)
    const start = this.held.get(midi)
    this.held.delete(midi)
    const end = this.engine.position()
    if (start === undefined || end === null || !state.isRecording) return
    const total = totalSteps(state.loop)
    const length = Math.max(1, Math.round((end - start + total) % total))
    state.recordNote({ step: quantize(start, 1, total), length, midi })
  }

  drum(drum: Drum) {
    this.engine.hit(drum)
    const at = this.recordStep("rhythm", 1, drum)
    if (at) useMusic.getState().recordHit(at.position, drum)
  }

  togglePlay() {
    const state = useMusic.getState()
    if (state.isPlaying) {
      this.engine.stop()
      state.setPlaying(false)
    } else {
      void this.engine.play(state.tempo, false)
      state.setPlaying(true)
    }
  }

  /** Recording starts with one bar of clicks when the loop stands still, else right away. */
  toggleRecord() {
    const state = useMusic.getState()
    if (state.isRecording) {
      state.setRecording(false)
    } else if (state.isPlaying) {
      state.setRecording(true)
    } else {
      state.setRecording(true)
      void this.engine.play(state.tempo, true)
      state.setPlaying(true)
    }
  }

  dispose() {
    this.engine.dispose()
    useMusic.getState().setPlaying(false)
  }
}

const LooperContext = createContext<Looper | null>(null)

/** Owns the looper for the app's lifetime and keeps its tempo, length, volumes and samples in step with the store. */
export function LooperProvider({ children }: { children: ReactNode }) {
  const [looper, setLooper] = useState<Looper | null>(null)
  const tempo = useMusic((s) => s.tempo)
  const length = useMusic((s) => totalSteps(s.loop))
  const volume = useMusic((s) => s.volume)
  const instrument = useMusic((s) => s.instrument)

  // Created in an effect, so its AudioContext is closed exactly once per mount.
  useEffect(() => {
    const created = new Looper()
    setLooper(created)
    return () => created.dispose()
  }, [])
  useEffect(() => looper?.engine.setTempo(tempo), [looper, tempo])
  useEffect(() => looper?.engine.setLength(length), [looper, length])
  useEffect(() => {
    for (const track of TRACKS) looper?.engine.setVolume(track, volume[track])
  }, [looper, volume])
  useEffect(() => {
    looper?.engine.preload(instrument)
    looper?.engine.preload("drums")
  }, [looper, instrument])

  return looper && <LooperContext value={looper}>{children}</LooperContext>
}

export function useLooper(): Looper {
  const looper = useContext(LooperContext)
  if (!looper) throw new Error("useLooper needs a LooperProvider")
  return looper
}
