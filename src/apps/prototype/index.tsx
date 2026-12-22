import { Play, RotateCcw, Skull } from "lucide-react"
import { useState } from "react"

import { Game } from "@/apps/prototype/game"
import { t } from "@/apps/prototype/lib/i18n"
import { meta } from "@/apps/prototype/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { GameView, MusicButton, useGame } from "@/game/game-view"
import { useSoundSetting } from "@/game/music"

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
  // Prototype keeps its own music and effects; the shared switch mutes all of them.
  const sound = useSoundSetting((on) => gameRef.current?.setSoundOn(on))
  const { canvasRef, gameRef } = useGame((canvas) => {
    const game = new Game(canvas, { onGameOver: () => setStatus("over") })
    game.setSoundOn(sound.on)
    return game
  })

  const start = () => {
    gameRef.current?.start()
    setStatus("playing")
  }

  return (
    <GameView title={meta.title} canvasRef={canvasRef} end={<MusicButton {...sound} />}>
      {status !== "playing" && <GameOverlay screen={SCREENS[status]} onAction={start} />}
    </GameView>
  )
}
