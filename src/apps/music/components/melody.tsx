import { useLooper } from "@/apps/music/hooks/use-looper"
import { displayChord, displayNote, t } from "@/apps/music/lib/i18n"
import { MAJOR_STEPS, chordId, noteId, noteName } from "@/apps/music/lib/theory"
import { noteLook } from "@/apps/music/components/note-look"
import { PlaySurface } from "@/apps/music/components/play-surface"
import { useCurrentChord, useMusic } from "@/apps/music/store"
import { cn } from "@/lib/utils"

export const OCTAVES = 3
/** Scale degrees followed by a whole step: the other five notes sit between them, like black keys. */
const BETWEEN = [0, 1, 3, 4, 5]

const play = (midi: number) => `n:${midi}`

/** The lowest root of the keyboard: C4 to F4, or F#3 to B3 so the range stays around the middle. */
export const lowestRoot = (keyRoot: number) => 60 + keyRoot - (keyRoot > 5 ? 12 : 0)

/**
 * The melody of every instrument: a keyboard in the key, one octave per row, the lowest at the bottom.
 * The seven notes of the key always lie on the big keys, the other five on the small keys between them,
 * so every key has the same shape and no note appears twice. Notes light up with the sounding chord.
 */
export function Melody() {
  const looper = useLooper()
  const keyRoot = useMusic((s) => s.keyRoot)
  const chord = useCurrentChord()
  const midiOf = (key: string) => Number(key.slice(2))
  const roots = Array.from({ length: OCTAVES }, (_, octave) => lowestRoot(keyRoot) + 12 * octave).reverse()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="h-4 text-xs text-muted-foreground">
        {chord !== null && t("fits", { chord: displayChord(chordId(chord, keyRoot)) })}
      </p>
      <PlaySurface
        className="flex min-h-0 flex-1 flex-col gap-2"
        onDown={(key) => looper.noteDown(midiOf(key))}
        onUp={(key) => looper.noteUp(midiOf(key))}
      >
        {(pressed) =>
          roots.map((root) => (
            <div key={root} className="relative grid min-h-0 flex-1 grid-cols-7 gap-1">
              {MAJOR_STEPS.map((step) => {
                const midi = root + step
                return (
                  <button
                    key={midi}
                    type="button"
                    data-play={play(midi)}
                    aria-label={displayNote(noteId(midi, keyRoot))}
                    className={cn(
                      "flex items-end justify-center rounded-b-lg pb-2.5 text-sm font-bold transition-transform duration-75",
                      noteLook(midi, keyRoot, chord),
                      pressed.has(play(midi)) && "brightness-90 dark:brightness-125",
                    )}
                  >
                    {/* The root carries its octave, so the three rows can be told apart. */}
                    {displayNote(step === 0 ? noteId(midi, keyRoot) : noteName(midi, keyRoot))}
                  </button>
                )
              })}
              {BETWEEN.map((degree) => {
                const midi = root + MAJOR_STEPS[degree] + 1
                return (
                  <button
                    key={midi}
                    type="button"
                    data-play={play(midi)}
                    aria-label={displayNote(noteId(midi, keyRoot))}
                    style={{ left: `calc(${((degree + 1) / 7) * 100}% - 4.5%)` }}
                    className={cn(
                      "absolute top-0 flex h-[48%] w-[9%] items-end justify-center rounded-b-md pb-1.5 text-[10px] font-semibold",
                      "bg-[color-mix(in_srgb,var(--muted-foreground)_70%,var(--background))] text-background",
                      pressed.has(play(midi)) && "brightness-75 dark:brightness-125",
                    )}
                  >
                    {displayNote(noteName(midi, keyRoot))}
                  </button>
                )
              })}
            </div>
          ))
        }
      </PlaySurface>
    </div>
  )
}
