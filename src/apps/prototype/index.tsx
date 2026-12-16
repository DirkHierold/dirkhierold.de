import { Play, RotateCcw, Skull } from "lucide-react"
import { useState } from "react"

import { Game } from "@/apps/prototype/game"
import { t } from "@/apps/prototype/lib/i18n"
import { meta } from "@/apps/prototype/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameView, useGame } from "@/game/game-view"

type Status = "ready" | "playing" | "over"

const SCREENS: Record<Exclude<Status, "playing">, GameScreen> = {
  ready: {
    icon: Play,
    tone: "primary",
    title: "Prototype Adventure",
    description: t("readyText"),
    action: t("start"),
    actionIcon: Play,
  },
  over: {
    icon: Skull,
    tone: "destructive",
    title: t("overTitle"),
    description: t("overText"),
    action: t("newGame"),
    actionIcon: RotateCcw,
  },
}

export default function PrototypeApp() {
  const [status, setStatus] = useState<Status>("ready")
  const { canvasRef, gameRef } = useGame((canvas) => new Game(canvas, { onGameOver: () => setStatus("over") }))

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  return (
    <GameView title={meta.title} background="#000000" canvasRef={canvasRef}>
      {status !== "playing" && <GameOverlay screen={SCREENS[status]} onAction={start} />}
    </GameView>
  )
}
