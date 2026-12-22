import { Flag, Play, RotateCcw, Skull, Trophy } from "lucide-react"
import { useState } from "react"

import { Game, type Progress } from "@/apps/rescue/game"
import { LEVELS } from "@/apps/rescue/levels"
import { t } from "@/apps/rescue/lib/i18n"
import { meta } from "@/apps/rescue/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameStat, GameStats, GameView, MusicButton, useGame } from "@/game/game-view"
import { useGameMusic } from "@/game/music"

type Status = "ready" | "playing" | "won"

const READY: GameScreen = {
  icon: Play,
  tone: "primary",
  title: t("readyTitle"),
  description: t("readyText"),
  action: t("play"),
  actionIcon: Play,
}

const won = (deaths: number): GameScreen => ({
  icon: Trophy,
  tone: "success",
  title: t("wonTitle"),
  description: deaths === 0 ? t("wonPerfect") : t("wonText"),
  action: t("newGame"),
  actionIcon: RotateCcw,
})

export default function RescueApp() {
  const [status, setStatus] = useState<Status>("ready")
  const [progress, setProgress] = useState<Progress>({ level: 1, deaths: 0 })
  const music = useGameMusic()
  const { canvasRef, gameRef } = useGame(
    (canvas) => new Game(canvas, { onProgress: setProgress, onWin: () => setStatus("won") })
  )

  const start = () => {
    music.play()
    gameRef.current?.start()
    setStatus("playing")
  }

  const backToMenu = () => {
    gameRef.current?.reset()
    setStatus("ready")
  }

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      // While a game runs, the back arrow leads to the menu (level 1) instead of the home page.
      back={status === "ready" ? undefined : backToMenu}
      center={
        <GameStats>
          <GameStat icon={Flag} label={t("level", { n: progress.level, max: LEVELS.length })}>
            {progress.level}/{LEVELS.length}
          </GameStat>
          <GameStat icon={Skull} label={t("deaths", { n: progress.deaths })}>{progress.deaths}</GameStat>
        </GameStats>
      }
      end={<MusicButton {...music} />}
    >
      {status !== "playing" && (
        <GameOverlay screen={status === "ready" ? READY : won(progress.deaths)} onAction={start} />
      )}
    </GameView>
  )
}
