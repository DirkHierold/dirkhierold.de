import { Play, RotateCcw, Sigma, Skull, Star, Trophy } from "lucide-react"
import { useState } from "react"

import { Game, type Scores } from "@/apps/evade/game"
import { t } from "@/apps/evade/lib/i18n"
import { meta } from "@/apps/evade/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameStat, GameStats, GameView, MusicButton, useGame } from "@/game/game-view"
import { useGameMusic } from "@/game/music"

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
  const music = useGameMusic()
  const { canvasRef, gameRef } = useGame(
    (canvas) => new Game(canvas, { onScores: setScores, onGameOver: () => setStatus("over") })
  )

  const start = () => {
    music.play()
    gameRef.current?.start()
    setStatus("playing")
  }

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      center={
        <GameStats>
          <GameStat icon={Star} label={t("score", { n: scores.score })}>{scores.score}</GameStat>
          <GameStat icon={Trophy} label={t("highscore", { n: scores.highscore })}>{scores.highscore}</GameStat>
          <GameStat icon={Sigma} label={t("alltime", { n: scores.alltime })}>{scores.alltime}</GameStat>
        </GameStats>
      }
      end={<MusicButton {...music} />}
    >
      {status !== "playing" && (
        <GameOverlay screen={status === "ready" ? READY : gameOver(scores.score)} onAction={start} />
      )}
    </GameView>
  )
}
