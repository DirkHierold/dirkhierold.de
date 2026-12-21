import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    title: "Music",
    description: "Looper mit Akkorden, Melodie und Rhythmus",
    record: "Aufnahme",
    play: "Abspielen",
    stop: "Stopp",
    metronome: "Metronom",
    tempo: "{n} BPM",
    tempoLabel: "Tempo",
    barsOne: "1 Takt",
    barsMany: "{n} Takte",
    barsLabel: "Länge",
    key: "Tonart",
    keyName: "{root}-Dur",
    noteSharp: "{note}is",
    noteFlat: "{note}es",
    noteB: "H",
    noteBb: "B",
    noteEb: "Es",
    noteAb: "As",
    chords: "Akkorde",
    melody: "Melodie",
    rhythm: "Rhythmus",
    track: "Spur",
    mute: "Stumm schalten",
    unmute: "Wieder einschalten",
    undoTake: "Letzte Aufnahme löschen",
    clearTrack: "Spur leeren",
    major: "Dur",
    minor: "Moll",
    instrument: "Instrument",
    chooseInstrument: "Instrument wählen, jetzt {name}",
    layout: "Darstellung",
    layoutInstrument: "Wie das Instrument",
    layoutMatrix: "Matrix",
    layoutInstrumentHint: "Tasten wie beim echten Instrument",
    layoutMatrixHint: "Ein Raster für jedes Instrument",
    done: "Fertig",
    piano: "Klavier",
    guitar: "Gitarre",
    ukulele: "Ukulele",
    kalimba: "Kalimba",
    flute: "Flöte",
    drums: "Schlagzeug",
    kick: "Bass",
    snare: "Snare",
    hihat: "Hi-Hat",
    hihatClosed: "Hi-Hat zu",
    hihatOpen: "Hi-Hat offen",
    tomHigh: "Tom hoch",
    tomLow: "Tom tief",
    floorTom: "Standtom",
    crash: "Crash",
    ride: "Ride",
    fits: "Farbig: Töne von {chord}",
    string: "Saite {name}",
    fret: "Bund {n}",
    openString: "leer",
    fingering: "Griff",
  },
  en: {
    title: "Music",
    description: "Looper with chords, melody and rhythm",
    record: "Record",
    play: "Play",
    stop: "Stop",
    metronome: "Metronome",
    tempo: "{n} BPM",
    tempoLabel: "Tempo",
    barsOne: "1 bar",
    barsMany: "{n} bars",
    barsLabel: "Length",
    key: "Key",
    keyName: "{root} major",
    noteSharp: "{note}#",
    noteFlat: "{note}b",
    noteB: "B",
    noteBb: "Bb",
    noteEb: "Eb",
    noteAb: "Ab",
    chords: "Chords",
    melody: "Melody",
    rhythm: "Rhythm",
    track: "Track",
    mute: "Mute",
    unmute: "Unmute",
    undoTake: "Delete last take",
    clearTrack: "Clear track",
    major: "major",
    minor: "minor",
    instrument: "Instrument",
    chooseInstrument: "Choose instrument, now {name}",
    layout: "Layout",
    layoutInstrument: "Like the instrument",
    layoutMatrix: "Matrix",
    layoutInstrumentHint: "Keys like the real instrument",
    layoutMatrixHint: "One grid for every instrument",
    done: "Done",
    piano: "Piano",
    guitar: "Guitar",
    ukulele: "Ukulele",
    kalimba: "Kalimba",
    flute: "Recorder",
    drums: "Drums",
    kick: "Kick",
    snare: "Snare",
    hihat: "Hi-hat",
    hihatClosed: "Hi-hat closed",
    hihatOpen: "Hi-hat open",
    tomHigh: "High tom",
    tomLow: "Low tom",
    floorTom: "Floor tom",
    crash: "Crash",
    ride: "Ride",
    fits: "Coloured: notes of {chord}",
    string: "{name} string",
    fret: "Fret {n}",
    openString: "open",
    fingering: "Fingering",
  },
})

/**
 * Display name of a note id, with or without octave: "F#4" is "Fis4" in German, "B" is "H", "Bb" is "B".
 * Only for display; the loop and audio always use the international ids.
 */
export function displayNote(id: string): string {
  const [, letter, accidental, octave] = /^([A-G])([#b]?)(\d*)$/.exec(id) ?? []
  if (letter === undefined) return id
  return noteWithoutOctave(letter, accidental) + octave
}

function noteWithoutOctave(letter: string, accidental: string): string {
  const natural = letter === "B" ? t("noteB") : letter
  if (accidental === "#") return t("noteSharp", { note: natural })
  if (accidental === "") return natural
  if (letter === "B") return t("noteBb")
  if (letter === "E") return t("noteEb")
  if (letter === "A") return t("noteAb")
  return t("noteFlat", { note: natural })
}

/** Display name of a major key by its root, e.g. "B-Dur" in German for Bb. */
export const keyName = (rootId: string) => t("keyName", { root: displayNote(rootId) })

/** Display name of a chord id like "F#m": the root in the browser language plus "m" for minor. */
export function displayChord(id: string): string {
  const minor = id.endsWith("m")
  return displayNote(minor ? id.slice(0, -1) : id) + (minor ? "m" : "")
}

export const barsLabel = (n: number) => (n === 1 ? t("barsOne") : t("barsMany", { n }))
