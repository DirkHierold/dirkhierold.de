import { Play, RotateCcw, Repeat, Trophy } from "lucide-react"
import { useState } from "react"

import { Game } from "@/apps/dash/game"
import { t } from "@/apps/dash/lib/i18n"
import { meta } from "@/apps/dash/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameStat, GameStats, GameView, MusicButton, useGame } from "@/game/game-view"

type Status = "ready" | "playing" | "won"

const READY: GameScreen = {
  icon: Play,
  tone: "primary",
  title: meta.title,
  description: t("readyText"),
  action: t("start"),
  actionIcon: Play,
}

const won = (attempts: number): GameScreen => ({
  icon: Trophy,
  tone: "success",
  title: t("wonTitle"),
  description: attempts === 1 ? t("wonOne") : t("wonMany", { n: attempts }),
  action: t("newGame"),
  actionIcon: RotateCcw,
})

export default function DashApp() {
  const [status, setStatus] = useState<Status>("ready")
  const [attempt, setAttempt] = useState(1)
  const [musicOn, setMusicOn] = useState(false)
  const { canvasRef, gameRef } = useGame(
    (canvas) => new Game(canvas, { onAttempt: setAttempt, onWin: () => setStatus("won") })
  )

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  const toggleMusic = () => {
    gameRef.current?.setMusic(!musicOn)
    setMusicOn(!musicOn)
  }

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      center={
        <GameStats>
          <GameStat icon={Repeat} label={t("attempt", { n: attempt })}>{attempt}</GameStat>
        </GameStats>
      }
      end={<MusicButton on={musicOn} onToggle={toggleMusic} />}
    >
      {status !== "playing" && <GameOverlay screen={status === "ready" ? READY : won(attempt)} onAction={start} />}
    </GameView>
  )
}
