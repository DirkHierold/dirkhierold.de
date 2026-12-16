import type { PokeZen } from "@/apps/poke-zen/hooks/use-pokezen"
import { t } from "@/apps/poke-zen/lib/i18n"
import { backSprite, frontSprite, pokemonLabel } from "@/apps/poke-zen/lib/pokemon"
import type { SessionState } from "@/apps/poke-zen/lib/storage"
import pokeBall from "@/apps/poke-zen/poke-ball.png"
import { AppHeader } from "@/components/app-header"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Look = { text: string; border: string; message?: string }

const RUNNING: Look = { text: "text-foreground", border: "border-primary" }

const LOOKS: Record<Exclude<SessionState, "IDLE">, Look> = {
  RUNNING,
  ECO: RUNNING,
  SUCCESS: { text: "text-success", border: "border-success", message: t("caught") },
  FAILED: { text: "text-destructive", border: "border-destructive", message: t("fled") },
  COMPLETE: { text: "text-foreground", border: "border-primary", message: t("complete") },
  VIEW: { text: "text-muted-foreground", border: "border-border" },
}

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, "0")).join(":")

/** Everything but the Pokédex: the running catch, its result, or one caught Pokémon. */
export function SessionScreen({ zen }: { zen: PokeZen }) {
  const { game, pokemon, seconds, leaving } = zen
  if (game === "IDLE") return null

  const dim = game === "ECO"
  const running = dim || game === "RUNNING"
  const look = LOOKS[game]
  const revealed = running ? null : pokemon

  return (
    <div
      className={cn(
        "absolute inset-0 z-10 flex flex-col items-center",
        // Zen mode is pure black in both themes, so an OLED screen switches its pixels off.
        dim ? "dark bg-black text-foreground" : "bg-background pt-safe-top"
      )}
    >
      {!dim && (
        <div className="w-full max-w-3xl">
          <AppHeader title="PokeZen" back={running ? zen.requestLeave : zen.close} />
        </div>
      )}
      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-4">
        {dim ? (
          <PokeBallOutline />
        ) : (
          <>
            <div
              className={cn(
                "flex size-40 shrink-0 items-center justify-center rounded-4xl border-4 bg-card transition-colors duration-400",
                look.border
              )}
            >
              {revealed ? (
                <img
                  src={game === "FAILED" ? backSprite(revealed) : frontSprite(revealed)}
                  alt=""
                  className="size-4/5 object-contain"
                />
              ) : (
                <img src={pokeBall} alt="" className={cn("size-1/2 object-contain", running && "animate-wiggle")} />
              )}
            </div>
            <div className={cn("flex flex-col items-center gap-2 text-center", look.text)}>
              <p className="min-h-6 text-lg font-medium">{revealed && pokemonLabel(revealed)}</p>
              {look.message && <p className="max-w-64 text-sm">{look.message}</p>}
              {game !== "VIEW" && game !== "COMPLETE" && (
                <p className="text-4xl font-semibold tabular-nums">{formatTime(seconds)}</p>
              )}
              {leaving && <p className="max-w-64 text-sm text-destructive">{t("leaveWarning")}</p>}
            </div>
          </>
        )}
      </main>
      <footer
        className={cn(
          "flex w-full max-w-3xl shrink-0 gap-2 border-t px-4 pt-4 pb-safe-bottom *:flex-1",
          dim && "border-neutral-800 *:border-neutral-800! *:bg-neutral-900!"
        )}
      >
        <Actions zen={zen} />
      </footer>
    </div>
  )
}

function Actions({ zen }: { zen: PokeZen }) {
  if (zen.leaving) {
    return (
      <>
        <Button size="lg" onClick={zen.cancelLeave}>
          {t("stay")}
        </Button>
        <Button size="lg" variant="destructive" onClick={zen.fail}>
          {t("flee")}
        </Button>
      </>
    )
  }
  const back = zen.game === "RUNNING" ? zen.requestLeave : zen.game === "ECO" ? zen.undim : zen.close
  return (
    <>
      <Button size="lg" variant="outline" onClick={back}>
        {t("back")}
      </Button>
      {zen.game === "RUNNING" && (
        <Button size="lg" variant="outline" onClick={zen.dim}>
          {t("zen")}
        </Button>
      )}
      {zen.game === "COMPLETE" && (
        <Button size="lg" variant="destructive" onClick={zen.reset}>
          {t("reset")}
        </Button>
      )}
    </>
  )
}

function PokeBallOutline() {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="white"
      strokeWidth="5"
      strokeLinecap="round"
      className="size-9 animate-wiggle"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="44" />
      <path d="M6 50h27M67 50h27" />
      <circle cx="50" cy="50" r="17" />
      <circle cx="50" cy="50" r="7" />
      <rect x="80" y="43" width="8" height="14" rx="2" strokeWidth="3" />
    </svg>
  )
}
