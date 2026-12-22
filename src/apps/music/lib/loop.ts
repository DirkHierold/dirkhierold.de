/**
 * The loop: three tracks of events on a grid of sixteenth notes (steps). Framework-free and pure,
 * so the rules of recording are tested without audio.
 */
import type { ChordIndex } from "@/apps/music/lib/theory"

/** A step is always a sixteenth note: four to a quarter. */
export const STEPS_PER_QUARTER = 4
export const BAR_OPTIONS = [1, 2, 4, 8] as const
export type Bars = (typeof BAR_OPTIONS)[number]

/** The time signatures: 4/4 and 3/4 count quarters, 6/8 two dotted quarters of six sixteenths each. */
export const METERS = ["4/4", "3/4", "6/8"] as const
export type Meter = (typeof METERS)[number]
export const METER: Record<Meter, { beats: number; stepsPerBeat: number }> = {
  "4/4": { beats: 4, stepsPerBeat: 4 },
  "3/4": { beats: 3, stepsPerBeat: 4 },
  "6/8": { beats: 2, stepsPerBeat: 6 },
}
export const stepsPerBar = (meter: Meter) => METER[meter].beats * METER[meter].stepsPerBeat

export type Track = "chords" | "melody" | "rhythm"
export const TRACKS: readonly Track[] = ["chords", "melody", "rhythm"]

export const DRUMS = ["crash", "ride", "hihatOpen", "hihatClosed", "tomHigh", "tomLow", "snare", "floorTom", "kick"] as const
export type Drum = (typeof DRUMS)[number]

/** `take` numbers the recording passes, so the last one can be undone. */
export interface ChordEvent { step: number; chord: ChordIndex; take: number }
export interface NoteEvent { step: number; length: number; midi: number; take: number }
export interface HitEvent { step: number; drum: Drum; take: number }

export interface Loop {
  bars: Bars
  meter: Meter
  chords: ChordEvent[]
  melody: NoteEvent[]
  rhythm: HitEvent[]
}

export const emptyLoop = (bars: Bars = 4, meter: Meter = "4/4"): Loop => ({ bars, meter, chords: [], melody: [], rhythm: [] })

export const totalSteps = ({ bars, meter }: Pick<Loop, "bars" | "meter">) => bars * stepsPerBar(meter)

/** Rounds a position in steps to the nearest multiple of `grid`, wrapping at the end of the loop. */
export function quantize(position: number, grid: number, total: number): number {
  const step = Math.round(position / grid) * grid
  return ((step % total) + total) % total
}

const byStep = <T extends { step: number }>(events: T[]) => [...events].sort((a, b) => a.step - b.step)

/** A chord starts on a beat and replaces a chord that started on the same beat. */
export function addChord(loop: Loop, position: number, chord: ChordIndex, take: number): Loop {
  const step = quantize(position, METER[loop.meter].stepsPerBeat, totalSteps(loop))
  return { ...loop, chords: byStep([...loop.chords.filter((c) => c.step !== step), { step, chord, take }]) }
}

export function addNote(loop: Loop, note: NoteEvent): Loop {
  const others = loop.melody.filter((n) => n.step !== note.step || n.midi !== note.midi)
  return { ...loop, melody: byStep([...others, note]) }
}

export function addHit(loop: Loop, position: number, drum: Drum, take: number): Loop {
  const step = quantize(position, 1, totalSteps(loop))
  return { ...loop, rhythm: byStep([...loop.rhythm.filter((h) => h.step !== step || h.drum !== drum), { step, drum, take }]) }
}

/** The chord sounding at a step: the last one that started at or before it, else the last of the loop. */
export function chordEventAt(chords: ChordEvent[], step: number): ChordEvent | undefined {
  let found: ChordEvent | undefined
  for (const event of chords) if (event.step <= step) found = event
  return found ?? chords.at(-1)
}

/** Steps until the next chord starts (wrapping), the length a chord rings when played back. */
export function chordLength(chords: ChordEvent[], step: number, total: number): number {
  const next = chords.find((c) => c.step > step) ?? chords[0]
  const distance = next ? (next.step - step + total) % total : 0
  return distance === 0 ? total : distance
}

/** Removes the newest recording pass of a track. */
export function undoTake(loop: Loop, track: Track): Loop {
  const events: { take: number }[] = loop[track]
  if (events.length === 0) return loop
  const last = Math.max(...events.map((e) => e.take))
  return { ...loop, [track]: events.filter((e) => e.take !== last) }
}

export const clearTrack = (loop: Loop, track: Track): Loop => ({ ...loop, [track]: [] })

/** A longer loop repeats what was played; a shorter one keeps only its first bars. */
export function resize(loop: Loop, bars: Bars): Loop {
  const oldTotal = totalSteps(loop)
  const newTotal = totalSteps({ bars, meter: loop.meter })
  const fit = <T extends { step: number }>(events: T[]): T[] => {
    if (newTotal <= oldTotal) return events.filter((e) => e.step < newTotal)
    const copies: T[] = []
    for (let offset = 0; offset < newTotal; offset += oldTotal) copies.push(...events.map((e) => ({ ...e, step: e.step + offset })))
    return copies
  }
  return { ...loop, bars, chords: fit(loop.chords), melody: fit(loop.melody), rhythm: fit(loop.rhythm) }
}

/** A new time signature keeps every bar and the place of each event in its bar; what no longer fits is cut. */
export function changeMeter(loop: Loop, meter: Meter): Loop {
  const from = stepsPerBar(loop.meter)
  const to = stepsPerBar(meter)
  const fit = <T extends { step: number }>(events: T[]): T[] =>
    events.filter((e) => e.step % from < to).map((e) => ({ ...e, step: Math.floor(e.step / from) * to + (e.step % from) }))
  return { ...loop, meter, chords: fit(loop.chords), melody: fit(loop.melody), rhythm: fit(loop.rhythm) }
}
