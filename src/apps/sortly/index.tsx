import {
  ArrowRight, EyeOff, Flag, FlaskConical, FlaskRound, Footprints, Frown, Lock, Play, RotateCcw, Snowflake, Trophy,
  Undo2, type LucideIcon,
} from "lucide-react"
import { useState } from "react"

import { FeaturePreview } from "@/apps/sortly/components/feature-preview"
import { Game, type Progress } from "@/apps/sortly/game"
import { introOf, type Feature } from "@/apps/sortly/levels"
import { t } from "@/apps/sortly/lib/i18n"
import { meta } from "@/apps/sortly/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { Button } from "@/components/ui/button"
import { GameStat, GameStats, GameView, MusicButton, useGame } from "@/game/game-view"
import { useGameMusic } from "@/game/music"
import { storageKey } from "@/lib/storage"

type Status = "ready" | "intro" | "playing" | "won" | "stuck"

const LEVEL_KEY = storageKey("sortly", "level")

function savedLevel(): number {
  const level = Number(localStorage.getItem(LEVEL_KEY))
  return Number.isInteger(level) && level >= 1 ? level : 1
}

const READY: GameScreen = {
  icon: FlaskConical,
  tone: "primary",
  title: meta.title,
  description: t("readyText"),
  action: t("play"),
  actionIcon: Play,
}

const STUCK: GameScreen = {
  icon: Frown,
  tone: "destructive",
  title: t("stuckTitle"),
  description: t("stuckText"),
  action: t("undo"),
  actionIcon: Undo2,
}

const won = (level: number, moves: number): GameScreen => ({
  icon: Trophy,
  tone: "success",
  title: t("wonTitle", { n: level }),
  description: t("wonText", { moves }),
  action: t("next"),
  actionIcon: ArrowRight,
})

const INTROS: Record<Feature, { icon: LucideIcon; title: string; text: string; caption: string }> = {
  hidden: { icon: EyeOff, title: t("hiddenTitle"), text: t("hiddenText"), caption: t("hiddenCaption") },
  ice: { icon: Snowflake, title: t("iceTitle"), text: t("iceText"), caption: t("iceCaption") },
  small: { icon: FlaskRound, title: t("smallTitle"), text: t("smallText"), caption: t("smallCaption") },
  lock: { icon: Lock, title: t("lockTitle"), text: t("lockText"), caption: t("lockCaption") },
}

const intro = (feature: Feature): GameScreen => ({
  icon: INTROS[feature].icon,
  tone: "primary",
  title: INTROS[feature].title,
  description: INTROS[feature].text,
  action: t("letsGo"),
  actionIcon: Play,
})

export default function SortlyApp() {
  const [status, setStatus] = useState<Status>("ready")
  const [progress, setProgress] = useState<Progress>(() => ({ level: savedLevel(), moves: 0, canUndo: false, hint: null }))
  const [wonMoves, setWonMoves] = useState(0)
  const music = useGameMusic()
  const { canvasRef, gameRef } = useGame(
    (canvas) =>
      new Game(canvas, savedLevel(), {
        onProgress: (next) => {
          setProgress(next)
          localStorage.setItem(LEVEL_KEY, String(next.level))
        },
        onWin: (moves) => {
          setWonMoves(moves)
          setStatus("won")
        },
        onStuck: () => setStatus("stuck"),
      })
  )

  /** Starts the level, after the card of a feature it introduces. */
  const begin = (level: number) => {
    if (introOf(level)) {
      setStatus("intro")
    } else {
      gameRef.current?.play()
      setStatus("playing")
    }
  }

  const play = () => {
    gameRef.current?.play()
    setStatus("playing")
  }

  const actions: Record<Exclude<Status, "playing">, () => void> = {
    ready: () => {
      music.play()
      begin(progress.level)
    },
    intro: play,
    won: () => {
      gameRef.current?.next()
      begin(progress.level + 1)
    },
    stuck: () => {
      gameRef.current?.undo()
      setStatus("playing")
    },
  }

  const inLevel = status === "playing" || status === "stuck"
  const feature = status === "intro" ? introOf(progress.level) : null
  const screen =
    status === "ready" ? READY
    : status === "won" ? won(progress.level, wonMoves)
    : status === "stuck" ? STUCK
    : feature ? intro(feature)
    : null

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      center={
        <GameStats>
          <GameStat icon={Flag} label={t("level", { n: progress.level })}>{progress.level}</GameStat>
          <GameStat icon={Footprints} label={t("moves", { n: progress.moves })}>{progress.moves}</GameStat>
        </GameStats>
      }
      end={
        <>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("undo")}
            disabled={!inLevel || !progress.canUndo}
            onClick={() => {
              gameRef.current?.undo()
              setStatus("playing")
            }}
          >
            <Undo2 />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("restart")}
            disabled={!inLevel || !progress.canUndo}
            onClick={() => {
              gameRef.current?.restart()
              setStatus("playing")
            }}
          >
            <RotateCcw />
          </Button>
          <MusicButton {...music} />
        </>
      }
    >
      {status === "playing" && progress.hint && (
        <p className="pointer-events-none absolute inset-x-6 bottom-6 pb-safe-bottom text-center text-sm text-muted-foreground">
          {t(progress.hint === "select" ? "hintSelect" : "hintPour")}
        </p>
      )}
      {screen && status !== "playing" && (
        <GameOverlay screen={screen} onAction={actions[status]}>
          {feature && (
            <div className="flex flex-col items-center gap-3 rounded-lg bg-muted p-3 pt-5 text-center text-xs text-muted-foreground">
              <FeaturePreview feature={feature} />
              {INTROS[feature].caption}
            </div>
          )}
        </GameOverlay>
      )}
    </GameView>
  )
}
