/**
 * The instruments of the melody track and their samples. All samples are self-hosted under
 * /music-assets/ and pitch-shifted by Tone.Sampler to the notes between them:
 * - piano: Salamander Grand Piano (CC BY 3.0, Alexander Holm)
 * - guitar (also used for the ukulele, both have nylon strings): classical guitar by "quartertone" on
 *   Freesound, via nbrosowsky/tonejs-instruments (CC BY 3.0)
 * - kalimba, recorder, drums: Versilian Community Sample Library (CC0, Versilian Studios); the kalimba
 *   is retuned to equal temperament, the recorder files are named by their sounding pitch
 */

export const INSTRUMENTS = ["piano", "guitar", "ukulele", "kalimba", "flute"] as const
export type Instrument = (typeof INSTRUMENTS)[number]

export interface SampleSet {
  baseUrl: string
  urls: Record<string, string>
  /** Seconds a note fades after the finger is lifted. */
  release: number
}

const files = (ext: string, notes: string[]) =>
  Object.fromEntries(notes.map((note) => [note, `${note.replace("#", "s")}.${ext}`]))

export const SAMPLE_SETS: Record<"piano" | "guitar" | "kalimba" | "flute", SampleSet> = {
  piano: { baseUrl: "/music-assets/piano/", urls: files("mp3", ["C3", "C4", "C5"]), release: 1 },
  guitar: { baseUrl: "/music-assets/guitar/", urls: files("mp3", ["E2", "A2", "D3", "G3", "B3", "E4", "A4", "D5", "G5"]), release: 1.5 },
  kalimba: { baseUrl: "/music-assets/kalimba/", urls: files("m4a", ["D#4", "F#4", "G#4", "B4", "C#5", "D#5", "F#5", "A5"]), release: 1.5 },
  flute: { baseUrl: "/music-assets/recorder/", urls: files("m4a", ["C6", "D6", "E6", "F#6", "G6", "A#6", "C7"]), release: 0.12 },
}

/** The ukulele plays the guitar samples in its own range. */
export const sampleSetOf = (instrument: Instrument): keyof typeof SAMPLE_SETS =>
  instrument === "ukulele" ? "guitar" : instrument

export const DRUM_FILES = {
  kick: "kick", snare: "snare", hihatClosed: "hihat-closed", hihatOpen: "hihat-open", tomHigh: "tom-high",
  tomLow: "tom-low", floorTom: "tom-low", crash: "crash", ride: "ride",
} as const

/** Open strings, highest first as in a tab: guitar e B G D A E, ukulele A E C G (re-entrant G). */
export const STRINGS: Record<"guitar" | "ukulele", number[]> = {
  guitar: [64, 59, 55, 50, 45, 40],
  ukulele: [69, 64, 60, 67],
}

/** The recorder sounds an octave above its written range c''–d''': C6 to D7, all semitones. */
export const FLUTE_RANGE = { low: 84, high: 98 }

/**
 * Fingerings of the German soprano recorder, one per semitone from C: thumb hole first, then holes 1–7;
 * 1 closed, 0 open, 2 half closed.
 */
export const FLUTE_FINGERINGS: readonly string[] = [
  "11111111", "11111112", "11111110", "11111120", "11111100", "11111000", "11110110", "11110000",
  "11101100", "11100000", "11011000", "11000000", "10100000", "01100000", "00100000",
]

/** Kalimba tines from left to right: the lowest in the middle, rising alternately to both sides. */
export const KALIMBA_ORDER = [7, 5, 3, 1, 0, 2, 4, 6]

/** Major pentatonic of a key (degrees 1 2 3 5 6), eight tines from the root upwards. */
export function kalimbaNotes(keyRoot: number): number[] {
  const root = 60 + keyRoot - (keyRoot > 7 ? 12 : 0)
  const steps = [0, 2, 4, 7, 9, 12, 14, 16]
  return steps.map((step) => root + step)
}
