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
