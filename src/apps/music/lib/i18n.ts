import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    title: "Music",
    description: "Melodien und Akkorde komponieren, auf der Ukulele üben",
    play: "Abspielen",
    stop: "Stopp",
    rewind: "Zum Anfang",
    mode: "Modus",
    modeEditor: "Editor",
    modePractice: "Üben",
    modeFreePlay: "Freies Spiel",
    beats: "Schläge",
    key: "Tonart",
    tempo: "Tempo",
    keyName: "{root}-Dur",
    noteSharp: "{note}is",
    noteFlat: "{note}es",
    noteB: "H",
    noteBb: "B",
    noteEb: "Es",
    noteAb: "As",
    undo: "Rückgängig",
    redo: "Wiederholen",
    songName: "Songname",
    save: "Speichern",
    load: "Laden",
    loaded: "„{name}“ geladen.",
    loadFailed: "„{name}“ konnte nicht geladen werden.",
    saveFailed: "Speichern fehlgeschlagen.",
    notesIn: "Töne in {key}",
    chordsIn: "Akkorde in {key}",
    chromatic: "Chromatisch",
    duration: "Länge in Schlägen: {n}",
    chords: "Akkorde",
    ukulele: "Ukulele",
    emptyNote: "Keine Note",
    openString: "Leere Saite",
    fret: "Bund {n}",
  },
  en: {
    title: "Music",
    description: "Compose melodies and chords, practise on the ukulele",
    play: "Play",
    stop: "Stop",
    rewind: "Rewind",
    mode: "Mode",
    modeEditor: "Editor",
    modePractice: "Practice",
    modeFreePlay: "Free Play",
    beats: "Beats",
    key: "Key",
    tempo: "Tempo",
    keyName: "{root} Major",
    noteSharp: "{note}#",
    noteFlat: "{note}b",
    noteB: "B",
    noteBb: "Bb",
    noteEb: "Eb",
    noteAb: "Ab",
    undo: "Undo",
    redo: "Redo",
    songName: "Song name",
    save: "Save",
    load: "Load",
    loaded: "Loaded “{name}”.",
    loadFailed: "Could not load “{name}”.",
    saveFailed: "Saving failed.",
    notesIn: "Notes in {key}",
    chordsIn: "Chords in {key}",
    chromatic: "Chromatic",
    duration: "Duration in beats: {n}",
    chords: "Chords",
    ukulele: "Ukulele",
    emptyNote: "No note",
    openString: "Open string",
    fret: "Fret {n}",
  },
})

/**
 * Display name of a note id, with or without octave: "F#4" is "Fis4" in German, "B" is "H", "Bb" is "B".
 * Only for display; songs, audio and MusicXML always use the international ids.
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

/** Display name of a key id like "Bb Major", e.g. "B-Dur" in German. */
export const keyName = (key: string) => t("keyName", { root: displayNote(key.replace(/ Major$/, "")) })
