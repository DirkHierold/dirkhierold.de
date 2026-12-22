/**
 * Music theory of the looper: major keys, their six chords and note names.
 * Pitches are MIDI numbers, pitch classes 0–11 (C = 0). Note ids are international ("F#4", "Bb");
 * `displayNote` in `lib/i18n.ts` turns them into the browser language.
 */

/** Roots of the twelve major keys in circle-of-fifths order: C, G, D, … F. */
export const KEY_ROOTS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5] as const

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
/** Keys written with flats: F, Bb, Eb, Ab, Db. */
const FLAT_KEYS = new Set([5, 10, 3, 8, 1])

export const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11]

export const pitchClass = (midi: number) => ((midi % 12) + 12) % 12

/** Note id without octave, spelled for the key: sharps in G, D, A, E, B and F# major, flats in F to Db major. */
export function noteName(pc: number, keyRoot: number): string {
  return (FLAT_KEYS.has(keyRoot) ? FLAT_NAMES : SHARP_NAMES)[pitchClass(pc)]
}

/** Note id with octave, e.g. 60 → "C4". */
export function noteId(midi: number, keyRoot: number): string {
  return noteName(midi, keyRoot) + String(Math.floor(midi / 12) - 1)
}

/** The seven pitch classes of a major key. */
export function scale(keyRoot: number): number[] {
  return MAJOR_STEPS.map((step) => pitchClass(keyRoot + step))
}

export const inScale = (midi: number, keyRoot: number) => scale(keyRoot).includes(pitchClass(midi))

/** Tonic, subdominant or dominant: the colour of a chord. */
export type ChordFunction = "T" | "S" | "D"

export interface ChordDegree {
  /** Scale degree 0–6 (I = 0). */
  degree: number
  roman: string
  minor: boolean
  fn: ChordFunction
}

/**
 * The six chords of a major key, in the order of the chord pad: a slice of the circle of fifths,
 * majors on top (IV I V), their relative minors below (ii vi iii).
 */
export const CHORDS: readonly ChordDegree[] = [
  { degree: 3, roman: "IV", minor: false, fn: "S" },
  { degree: 0, roman: "I", minor: false, fn: "T" },
  { degree: 4, roman: "V", minor: false, fn: "D" },
  { degree: 1, roman: "ii", minor: true, fn: "S" },
  { degree: 5, roman: "vi", minor: true, fn: "T" },
  { degree: 2, roman: "iii", minor: true, fn: "D" },
]

/** Index into `CHORDS`. */
export type ChordIndex = number

/** Pitch classes of a chord: root, third, fifth. */
export function chordPitchClasses(chord: ChordIndex, keyRoot: number): number[] {
  const steps = scale(keyRoot)
  const { degree } = CHORDS[chord]
  return [steps[degree], steps[(degree + 2) % 7], steps[(degree + 4) % 7]]
}

/** Chord id like "F" or "Dm" (international spelling). */
export function chordId(chord: ChordIndex, keyRoot: number): string {
  const [root] = chordPitchClasses(chord, keyRoot)
  return noteName(root, keyRoot) + (CHORDS[chord].minor ? "m" : "")
}

/** MIDI notes to play for a chord: a bass root plus a close triad between E3 and D#4 upwards. */
export function chordVoicing(chord: ChordIndex, keyRoot: number): number[] {
  const [root, third, fifth] = chordPitchClasses(chord, keyRoot)
  const base = root >= 4 ? 48 + root : 60 + root
  const above = (pc: number) => base + pitchClass(pc - root)
  return [base - 12, base, above(third), above(fifth)]
}

/** Moves a melody note to another key by the shortest interval (at most a tritone). */
export function transpose(midi: number, fromRoot: number, toRoot: number): number {
  const shift = pitchClass(toRoot - fromRoot)
  return midi + (shift > 6 ? shift - 12 : shift)
}
