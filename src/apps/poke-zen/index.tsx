import "./poke-zen.css"

import { PokedexGrid } from "@/apps/poke-zen/components/pokedex-grid"
import { SessionScreen } from "@/apps/poke-zen/components/session-screen"
import { usePokeZen } from "@/apps/poke-zen/hooks/use-pokezen"
import { t } from "@/apps/poke-zen/lib/i18n"
import { AppHeader } from "@/components/app-header"
import { Button } from "@/components/ui/button"
import { useDocumentMeta } from "@/hooks/use-document-meta"

/** Focus timer: a Pokémon is caught only if the phone is left alone until the time is up. */
export default function PokeZenApp() {
  useDocumentMeta({ title: "PokeZen", description: t("description") })
  const zen = usePokeZen()

  return (
    <div className="app-surface bg-background">
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col pt-safe-top" inert={zen.game !== "IDLE"}>
        <AppHeader title="PokeZen" />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          <PokedexGrid caught={zen.caught} latest={zen.latest} onView={zen.view} />
        </main>
        <footer className="shrink-0 border-t px-4 pt-4 pb-safe-bottom">
          <Button size="lg" className="w-full" onClick={zen.start}>
            {t("catch")}
          </Button>
        </footer>
      </div>
      <SessionScreen zen={zen} />
    </div>
  )
}
