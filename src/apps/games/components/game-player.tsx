import { LoaderCircle } from "lucide-react"
import type Phaser from "phaser"
import { useEffect, useRef, useState } from "react"
import { Navigate, useParams } from "react-router"

import { findGame, type GameEntry } from "@/apps/games/games"
import { AppHeader } from "@/components/app-header"
import { useDocumentMeta } from "@/hooks/use-document-meta"
import { t } from "@/apps/games/lib/i18n"

/** Runs one Phaser game full-screen below the header; unknown ids go back to the overview. */
export function GamePlayer() {
  const game = findGame(useParams().gameId)
  if (!game) return <Navigate to="/games" replace />
  return <GameCanvas key={game.id} game={game} />
}

function GameCanvas({ game }: { game: GameEntry }) {
  useDocumentMeta({ title: `${game.title} · Games` })
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const parent = containerRef.current
    if (!parent) return
    let instance: Phaser.Game | undefined
    let cancelled = false
    void game.load().then(({ createGame }) => {
      if (cancelled) return
      instance = createGame(parent)
      setLoading(false)
    })
    return () => {
      cancelled = true
      instance?.destroy(true)
    }
  }, [game])

  return (
    <div className="game-surface pt-safe-top" style={{ background: game.background }}>
      <AppHeader title={game.title} back="/games" />
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        {loading && (
          <LoaderCircle
            aria-label={t("loading")}
            className="absolute inset-0 m-auto size-8 animate-spin text-muted-foreground"
          />
        )}
      </div>
    </div>
  )
}
