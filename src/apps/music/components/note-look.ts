import { CHORDS, chordPitchClasses, inScale, pitchClass, type ChordIndex } from "@/apps/music/lib/theory"

/**
 * The colours of a playable note: the sounding chord's root in its full function colour, its other
 * notes tinted, the rest of the key plain, notes outside the key muted. Same for every instrument.
 */
export function noteLook(midi: number, keyRoot: number, chord: ChordIndex | null): string {
  if (chord !== null) {
    const tones = chordPitchClasses(chord, keyRoot)
    const index = tones.indexOf(pitchClass(midi))
    const fn = `fn-${CHORDS[chord].fn}`
    if (index === 0) return `${fn} fn-solid border-2`
    if (index > 0) return `${fn} fn-tint border-2`
  }
  return inScale(midi, keyRoot)
    ? "border border-border bg-card text-foreground"
    : "border border-transparent bg-muted text-muted-foreground"
}

/** A pressed note grows a little, like the buttons of the free play before. */
export const PRESSED = "scale-105 brightness-90 dark:brightness-125"
