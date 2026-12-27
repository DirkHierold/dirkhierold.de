import { CalendarCheck, Flag, Play, RotateCcw, Trophy } from "lucide-react"
import { useState } from "react"

import { Game } from "@/apps/dash/game"
import { t } from "@/apps/dash/lib/i18n"
import { meta } from "@/apps/dash/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameStat, GameStats, GameView, MusicButton, useGame } from "@/game/game-view"
import { useGameMusic } from "@/game/music"
import { BestResult } from "@/game/records"

type Status = "ready" | "playing" | "won"

/** How far the player got today, in percent of the course. */
const bestPercent = new BestResult("dash", "percent", "higher")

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
  const [progress, setProgress] = useState(0)
  const [todayBest, setTodayBest] = useState(() => bestPercent.bests.today ?? 0)
  const music = useGameMusic()
  const { canvasRef, gameRef } = useGame(
    (canvas) =>
      new Game(canvas, {
        // The music starts over with every attempt.
        onAttempt: (n) => {
          setAttempt(n)
          music.play()
        },
        onProgress: (percent) => {
          setProgress(percent)
          if (bestPercent.beats(percent, bestPercent.bests.today)) setTodayBest(bestPercent.submit(percent).today ?? percent)
        },
        onWin: () => setStatus("won"),
      })
  )

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      center={
        <GameStats>
          <GameStat icon={Flag} label={t("progress", { n: progress })}>{progress} %</GameStat>
          <GameStat icon={CalendarCheck} label={t("todayBest", { n: todayBest })}>{todayBest} %</GameStat>
        </GameStats>
      }
      end={<MusicButton {...music} />}
    >
      {status !== "playing" && <GameOverlay screen={status === "ready" ? READY : won(attempt)} onAction={start} />}
    </GameView>
  )
}
