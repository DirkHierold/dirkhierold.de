import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import type { Instrument } from "@/apps/music/lib/instruments"
import {
  BAR_OPTIONS, METERS, addChord, addHit, addNote, changeMeter, chordEventAt, clearTrack, emptyLoop, resize, undoTake,
  type Bars, type Drum, type Loop, type Meter, type NoteEvent, type Track,
} from "@/apps/music/lib/loop"
import { transpose, type ChordIndex } from "@/apps/music/lib/theory"
import { storageKey } from "@/lib/storage"

export const TEMPO_RANGE = { min: 60, max: 160 } as const

interface MusicState {
  keyRoot: number
  tempo: number
  loop: Loop
  muted: Record<Track, boolean>
  /** Loudness of each track, 0 to 1. */
  volume: Record<Track, number>
  metronome: boolean
  tab: Track
  instrument: Instrument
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
  setMeter: (meter: Meter) => void
  setVolume: (track: Track, volume: number) => void
  setTab: (tab: Track) => void
  setInstrument: (instrument: Instrument) => void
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
      volume: { chords: 0.8, melody: 0.8, rhythm: 0.8 },
      metronome: true,
      tab: "chords",
      instrument: "piano",
      take: 1,
      isPlaying: false,
      isRecording: false,
      playStep: null,
      lastChord: null,

      setKey: (keyRoot) => set((s) => ({
        keyRoot,
        loop: { ...s.loop, melody: s.loop.melody.map((n) => ({ ...n, midi: transpose(n.midi, s.keyRoot, keyRoot) })) },
      })),
      setTempo: (tempo) => set({ tempo: Math.min(TEMPO_RANGE.max, Math.max(TEMPO_RANGE.min, Math.round(tempo))) }),
      setBars: (bars) => set((s) => ({ loop: resize(s.loop, bars) })),
      setMeter: (meter) => set((s) => ({ loop: changeMeter(s.loop, meter) })),
      setVolume: (track, volume) => set((s) => ({ volume: { ...s.volume, [track]: Math.min(1, Math.max(0, volume)) } })),
      setTab: (tab) => set({ tab }),
      setInstrument: (instrument) => set({ instrument }),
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
      // Version 2: the melody is always the keyboard, the loop has a time signature, tracks have a volume.
      version: 2,
      migrate: (stored) => {
        const { melodyLayout: _melody, rhythmLayout: _rhythm, ...rest } = (stored ?? {}) as Record<string, unknown>
        return rest
      },
      partialize: (s) => ({
        keyRoot: s.keyRoot, tempo: s.tempo, loop: s.loop, muted: s.muted, volume: s.volume, metronome: s.metronome,
        tab: s.tab, instrument: s.instrument, take: s.take,
      }),
      merge: (stored, current) => {
        const saved = (stored ?? {}) as Partial<MusicState>
        const savedLoop = saved.loop
        const loop: Loop = savedLoop && BAR_OPTIONS.includes(savedLoop.bars)
          ? { ...savedLoop, meter: METERS.includes(savedLoop.meter) ? savedLoop.meter : "4/4" }
          : current.loop
        return { ...current, ...saved, loop, volume: { ...current.volume, ...saved.volume } }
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
