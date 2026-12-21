import { useLooper } from "@/apps/music/hooks/use-looper"
import { t } from "@/apps/music/lib/i18n"
import { DRUMS, type Drum } from "@/apps/music/lib/loop"
import { PlaySurface } from "@/apps/music/components/play-surface"
import { useMusic } from "@/apps/music/store"
import { cn } from "@/lib/utils"

const CYMBALS = new Set<Drum>(["crash", "ride", "hihatClosed", "hihatOpen"])

/** Cymbals brass-coloured, the kick dark, drums plain. */
function drumLook(drum: Drum): string {
  if (drum === "kick") return "border border-foreground bg-foreground text-background"
  if (CYMBALS.has(drum)) return "fn-D fn-tint border-2"
  return "border-2 border-border bg-card text-foreground"
}

/** A drum set seen from above, where each drum really stands: x, y of the centre and size on a 358 × 444 stage. */
const KIT: [Drum, number, number, number][] = [
  ["crash", 70, 70, 110], ["ride", 290, 80, 120], ["hihatClosed", 50, 212, 90], ["tomHigh", 152, 165, 84],
  ["tomLow", 240, 185, 90], ["snare", 115, 295, 100], ["floorTom", 292, 318, 110], ["kick", 198, 382, 110],
]

/** The rhythm track: the drum set, or the nine sounds as a 3 × 3 matrix of pads. */
export function Rhythm() {
  const looper = useLooper()
  const layout = useMusic((s) => s.rhythmLayout)

  return (
    <PlaySurface
      className={cn("min-h-0 flex-1", layout === "matrix" ? "grid grid-cols-3 grid-rows-3 gap-2.5" : "kit-stage flex items-center justify-center")}
      onDown={(key) => looper.drum(key.slice(2) as Drum)}
      onUp={() => undefined}
    >
      {(pressed) =>
        layout === "matrix" ? (
          DRUMS.map((drum) => (
            <button
              key={drum}
              type="button"
              data-play={`d:${drum}`}
              className={cn("flex items-end rounded-2xl p-3 text-left text-sm font-bold transition-transform duration-75", drumLook(drum), pressed.has(`d:${drum}`) && "scale-95 brightness-90 dark:brightness-125")}
            >
              {t(drum)}
            </button>
          ))
        ) : (
          <div className="kit relative">
            {KIT.map(([drum, x, y, size]) => (
              <button
                key={drum}
                type="button"
                data-play={`d:${drum}`}
                style={{ left: `${((x - size / 2) / 358) * 100}%`, top: `${((y - size / 2) / 444) * 100}%`, width: `${(size / 358) * 100}%` }}
                className={cn("absolute aspect-square rounded-full text-xs font-bold transition-transform duration-75", drumLook(drum), pressed.has(`d:${drum}`) && "scale-95 brightness-90 dark:brightness-125")}
              >
                {t(drum === "hihatClosed" ? "hihat" : drum)}
              </button>
            ))}
          </div>
        )
      }
    </PlaySurface>
  )
}
