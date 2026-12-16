import { ArrowLeft, Play, RotateCcw, Trophy } from "lucide-react"
import { useState } from "react"

import { Game, type Progress } from "@/apps/rescue/game"
import { LEVELS } from "@/apps/rescue/levels"
import { t } from "@/apps/rescue/lib/i18n"
import { meta } from "@/apps/rescue/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { Button } from "@/components/ui/button"
import { GameStats, GameView, MusicButton, useGame } from "@/game/game-view"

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
  const [musicOn, setMusicOn] = useState(false)
  const { canvasRef, gameRef } = useGame(
    (canvas) => new Game(canvas, { onProgress: setProgress, onWin: () => setStatus("won") })
  )

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  const backToMenu = () => {
    gameRef.current?.reset()
    setStatus("ready")
  }

  const toggleMusic = () => {
    gameRef.current?.setMusic(!musicOn)
    setMusicOn(!musicOn)
  }

  return (
    <GameView
      title={meta.title}
      background="#87CEEB"
      canvasRef={canvasRef}
      toolbar={
        <>
          <Button variant="outline" onClick={backToMenu} disabled={status === "ready"}>
            <ArrowLeft data-icon="inline-start" />
            {t("toMenu")}
          </Button>
          <GameStats>
            <span>{t("level", { n: progress.level, max: LEVELS.length })}</span>
            <span>{t("deaths", { n: progress.deaths })}</span>
          </GameStats>
          <MusicButton on={musicOn} onToggle={toggleMusic} />
        </>
      }
    >
      {status !== "playing" && (
        <GameOverlay screen={status === "ready" ? READY : won(progress.deaths)} onAction={start} />
      )}
    </GameView>
  )
}
