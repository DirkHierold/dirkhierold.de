import { Play, RotateCcw, Skull } from "lucide-react"
import { useState } from "react"

import { Game, type Scores } from "@/apps/evade/game"
import { t } from "@/apps/evade/lib/i18n"
import { meta } from "@/apps/evade/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameStats, GameView, useGame } from "@/game/game-view"

type Status = "ready" | "playing" | "over"

const READY: GameScreen = {
  icon: Play,
  tone: "primary",
  title: meta.title,
  description: t("readyText"),
  action: t("start"),
  actionIcon: Play,
}

const gameOver = (score: number): GameScreen => ({
  icon: Skull,
  tone: "destructive",
  title: t("overTitle"),
  description: score === 1 ? t("overOne") : t("overMany", { n: score }),
  action: t("newGame"),
  actionIcon: RotateCcw,
})

export default function EvadeApp() {
  const [status, setStatus] = useState<Status>("ready")
  const [scores, setScores] = useState<Scores>({ score: 0, highscore: 0, alltime: 0 })
  const { canvasRef, gameRef } = useGame(
    (canvas) => new Game(canvas, { onScores: setScores, onGameOver: () => setStatus("over") })
  )

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  return (
    <GameView
      title={meta.title}
      background="#87CEEB"
      canvasRef={canvasRef}
      toolbar={
        <GameStats>
          <span>{t("score", { n: scores.score })}</span>
          <span>{t("highscore", { n: scores.highscore })}</span>
          <span className="text-muted-foreground">{t("alltime", { n: scores.alltime })}</span>
        </GameStats>
      }
    >
      {status !== "playing" && (
        <GameOverlay screen={status === "ready" ? READY : gameOver(scores.score)} onAction={start} />
      )}
    </GameView>
  )
}
