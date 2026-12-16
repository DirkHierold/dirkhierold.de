import { useEffect, useRef } from "react"

import { t } from "@/apps/poke-zen/lib/i18n"
import { DEX_IDS, frontSprite, isEligible, pokemonLabel } from "@/apps/poke-zen/lib/pokemon"
import pokeBall from "@/apps/poke-zen/poke-ball.png"
import { Card } from "@/components/ui/card"
import { cn } from "@/lib/utils"

type PokedexGridProps = {
  caught: number[]
  latest: number | null
  onView: (id: number) => void
}

export function PokedexGrid({ caught, latest, onView }: PokedexGridProps) {
  const latestRef = useRef<HTMLButtonElement>(null)

  // The grid stays mounted below the session screen, so it is already scrolled when the user returns.
  const previousLatest = useRef(latest)
  useEffect(() => {
    if (previousLatest.current === latest) return
    previousLatest.current = latest
    latestRef.current?.scrollIntoView({ block: "center" })
  }, [latest])

  return (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
      {DEX_IDS.map((id) => {
        const isCaught = caught.includes(id)
        const locked = !isCaught && !isEligible(id, caught)
        return (
          <button
            key={id}
            ref={id === latest ? latestRef : undefined}
            type="button"
            disabled={!isCaught}
            onClick={() => onView(id)}
            className="flex min-w-0 flex-col items-center gap-1 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-default"
          >
            <Card
              className={cn(
                "aspect-square w-full items-center justify-center p-0",
                id === latest && "ring-2 ring-success"
              )}
            >
              <img
                src={isCaught ? frontSprite(id) : pokeBall}
                alt={isCaught ? "" : t("notCaught")}
                loading="lazy"
                className={cn(
                  "rounded-none! object-contain",
                  isCaught ? "size-4/5" : "size-1/2",
                  locked && "opacity-35 grayscale"
                )}
              />
            </Card>
            <span
              className={cn("w-full truncate text-center text-[10px] text-muted-foreground", locked && "opacity-40")}
            >
              {pokemonLabel(id)}
            </span>
          </button>
        )
      })}
    </div>
  )
}
