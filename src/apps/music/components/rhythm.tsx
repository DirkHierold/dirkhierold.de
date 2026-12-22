import { useLooper } from "@/apps/music/hooks/use-looper"
import { t } from "@/apps/music/lib/i18n"
import { DRUMS, type Drum } from "@/apps/music/lib/loop"
import { PlaySurface } from "@/apps/music/components/play-surface"
import { cn } from "@/lib/utils"

const CYMBALS = new Set<Drum>(["crash", "ride", "hihatClosed", "hihatOpen"])

/** Cymbals brass-coloured, the kick dark, drums plain. */
function drumLook(drum: Drum): string {
  if (drum === "kick") return "border border-foreground bg-foreground text-background"
  if (CYMBALS.has(drum)) return "fn-D fn-tint border-2"
  return "border-2 border-border bg-card text-foreground"
}

/** The rhythm track: the nine sounds of the drum kit as a 3 × 3 matrix of pads. */
export function Rhythm() {
  const looper = useLooper()

  return (
    <PlaySurface
      className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-2.5"
      onDown={(key) => looper.drum(key.slice(2) as Drum)}
      onUp={() => undefined}
    >
      {(pressed) =>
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
      }
    </PlaySurface>
  )
}
