import { useLooper } from "@/apps/music/hooks/use-looper"
import { displayChord, t } from "@/apps/music/lib/i18n"
import { CHORDS, chordId } from "@/apps/music/lib/theory"
import { PlaySurface } from "@/apps/music/components/play-surface"
import { useMusic } from "@/apps/music/store"
import { cn } from "@/lib/utils"

/** The six chords of the key, one button each, laid out like their slice of the circle of fifths. */
export function ChordPad() {
  const looper = useLooper()
  const keyRoot = useMusic((s) => s.keyRoot)
  const indexOf = (key: string) => Number(key.slice(2))

  return (
    <PlaySurface
      className="grid min-h-0 flex-1 grid-cols-3 grid-rows-2 gap-2.5"
      onDown={(key) => looper.chordDown(indexOf(key))}
      onUp={(key) => looper.chordUp(indexOf(key))}
    >
      {(pressed) =>
        CHORDS.map((chord, index) => {
          const name = displayChord(chordId(index, keyRoot))
          const quality = chord.minor ? t("minor") : t("major")
          return (
            <button
              key={chord.roman}
              type="button"
              data-play={`c:${index}`}
              aria-label={`${name} ${quality}`}
              className={cn(
                `fn-${chord.fn} fn-tint flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 transition-transform duration-75`,
                pressed.has(`c:${index}`) && "scale-105 brightness-95 dark:brightness-125",
              )}
            >
              <span className="text-sm font-semibold opacity-80">{chord.roman}</span>
              <span className="text-4xl leading-none font-bold">{name}</span>
              <span className="text-xs font-medium">{quality}</span>
            </button>
          )
        })
      }
    </PlaySurface>
  )
}
