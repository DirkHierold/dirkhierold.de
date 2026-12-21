import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import type { Instrument } from "@/apps/music/lib/instruments"
import {
  BAR_OPTIONS, addChord, addHit, addNote, chordEventAt, clearTrack, emptyLoop, resize, undoTake,
  type Bars, type Drum, type Loop, type NoteEvent, type Track,
} from "@/apps/music/lib/loop"
import { transpose, type ChordIndex } from "@/apps/music/lib/theory"
import { storageKey } from "@/lib/storage"

export type Layout = "instrument" | "matrix"
export const TEMPO_OPTIONS = [60, 70, 80, 90, 100, 110, 120, 130, 140] as const

interface MusicState {
  keyRoot: number
  tempo: number
  loop: Loop
  muted: Record<Track, boolean>
  metronome: boolean
  tab: Track
  instrument: Instrument
  melodyLayout: Layout
  rhythmLayout: Layout
  /** The next recording pass gets this number. */
  take: number
  isPlaying: boolean
  isRecording: boolean
  /** The step the loop is playing, null while stopped. */
  playStep: number | null
  /** The chord played last by hand, lights the notes while the loop stands still. */
  lastChord: ChordIndex | null

  setKey: (keyRoot: number) => void
  setTempo: (tempo: number) => void
  setBars: (bars: Bars) => void
  setTab: (tab: Track) => void
  setInstrument: (instrument: Instrument) => void
  setLayout: (track: "melody" | "rhythm", layout: Layout) => void
  toggleMetronome: () => void
  toggleMute: (track: Track) => void
  undoTake: (track: Track) => void
  clearTrack: (track: Track) => void
  setPlaying: (isPlaying: boolean) => void
  setRecording: (isRecording: boolean) => void
  setPlayStep: (step: number | null) => void
  playedChord: (chord: ChordIndex) => void
  recordChord: (position: number, chord: ChordIndex) => void
  recordNote: (note: Omit<NoteEvent, "take">) => void
  recordHit: (position: number, drum: Drum) => void
}

export const useMusic = create<MusicState>()(
  persist(
    (set) => ({
      keyRoot: 0,
      tempo: 90,
      loop: emptyLoop(4),
      muted: { chords: false, melody: false, rhythm: false },
      metronome: true,
      tab: "chords",
      instrument: "piano",
      melodyLayout: "matrix",
      rhythmLayout: "instrument",
      take: 1,
      isPlaying: false,
      isRecording: false,
      playStep: null,
      lastChord: null,

      setKey: (keyRoot) => set((s) => ({
        keyRoot,
        loop: { ...s.loop, melody: s.loop.melody.map((n) => ({ ...n, midi: transpose(n.midi, s.keyRoot, keyRoot) })) },
      })),
      setTempo: (tempo) => set({ tempo }),
      setBars: (bars) => set((s) => ({ loop: resize(s.loop, bars) })),
      setTab: (tab) => set({ tab }),
      setInstrument: (instrument) => set({ instrument }),
      setLayout: (track, layout) => set(track === "melody" ? { melodyLayout: layout } : { rhythmLayout: layout }),
      toggleMetronome: () => set((s) => ({ metronome: !s.metronome })),
      toggleMute: (track) => set((s) => ({ muted: { ...s.muted, [track]: !s.muted[track] } })),
      undoTake: (track) => set((s) => ({ loop: undoTake(s.loop, track) })),
      clearTrack: (track) => set((s) => ({ loop: clearTrack(s.loop, track) })),
      setPlaying: (isPlaying) => set((s) => ({ isPlaying, isRecording: isPlaying && s.isRecording })),
      setRecording: (isRecording) => set((s) => ({ isRecording, take: isRecording ? s.take + 1 : s.take })),
      setPlayStep: (playStep) => set({ playStep }),
      playedChord: (lastChord) => set({ lastChord }),
      recordChord: (position, chord) => set((s) => ({ loop: addChord(s.loop, position, chord, s.take) })),
      recordNote: (note) => set((s) => ({ loop: addNote(s.loop, { ...note, take: s.take }) })),
      recordHit: (position, drum) => set((s) => ({ loop: addHit(s.loop, position, drum, s.take) })),
    }),
    {
      name: storageKey("music", "looper"),
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (s) => ({
        keyRoot: s.keyRoot, tempo: s.tempo, loop: s.loop, muted: s.muted, metronome: s.metronome, tab: s.tab,
        instrument: s.instrument, melodyLayout: s.melodyLayout, rhythmLayout: s.rhythmLayout, take: s.take,
      }),
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<MusicState>
        const loop = saved.loop && BAR_OPTIONS.includes(saved.loop.bars) ? saved.loop : current.loop
        return { ...current, ...saved, loop }
      },
    },
  ),
)

/** The chord that lights the notes: the one sounding at the playhead, else the one played last. */
export function useCurrentChord(): ChordIndex | null {
  return useMusic((s) => {
    if (s.playStep !== null && !s.muted.chords) {
      const event = chordEventAt(s.loop.chords, s.playStep)
      if (event) return event.chord
    }
    return s.lastChord
  })
}
