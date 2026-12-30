import {
  ArrowDownToLine, ArrowRight, Eye, EyeOff, Flag, FlaskConical, FlaskRound, Footprints, Frown, Gift, KeyRound, Play, RotateCcw,
  Skull, Snowflake, Trophy, Undo2, type LucideIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"

import { FeaturePreview } from "@/apps/sortly/components/feature-preview"
import { Game, type Progress } from "@/apps/sortly/game"
import { HARDEST_LEVEL, introOf, type Feature } from "@/apps/sortly/levels"
import { t } from "@/apps/sortly/lib/i18n"
import { meta } from "@/apps/sortly/meta"
import { GameOverlay, type GameScreen } from "@/components/game-overlay"
import { Button } from "@/components/ui/button"
import { GameStat, GameStats, GameView, useGame } from "@/game/game-view"
import { currentTheme, onThemeChange } from "@/game/palette"
import { storageKey } from "@/lib/storage"

/** "looking": stuck, the card is closed and the field stays as it is until the player undoes or restarts. */
type Status = "ready" | "intro" | "playing" | "won" | "stuck" | "looking" | "jumped"

const LEVEL_KEY = storageKey("sortly", "level")

/** Switching the theme this often this fast jumps to the hardest levels. */
const JUMP_SWITCHES = 6
const JUMP_WINDOW = 3000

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
  action: t("stuckAction"),
  actionIcon: Eye,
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
  lock: { icon: Gift, title: t("lockTitle"), text: t("lockText"), caption: t("lockCaption") },
  key: { icon: KeyRound, title: t("keyTitle"), text: t("keyText"), caption: t("keyCaption") },
  fixed: { icon: ArrowDownToLine, title: t("fixedTitle"), text: t("fixedText"), caption: t("fixedCaption") },
}

const JUMPED: GameScreen = {
  icon: Skull,
  tone: "primary",
  title: t("jumpTitle", { n: HARDEST_LEVEL }),
  description: t("jumpText"),
  action: t("play"),
  actionIcon: Play,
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
  // After a jump the levels played are not saved: the reached level stays.
  const jumped = useRef(false)
  const { canvasRef, gameRef } = useGame(
    (canvas) =>
      new Game(canvas, savedLevel(), {
        onProgress: (next) => {
          setProgress(next)
          if (!jumped.current) localStorage.setItem(LEVEL_KEY, String(next.level))
        },
        onWin: (moves) => {
          setWonMoves(moves)
          setStatus("won")
        },
        onStuck: () => setStatus("stuck"),
      })
  )

  useEffect(() => {
    let theme = currentTheme()
    let switches: number[] = []
    return onThemeChange(() => {
      if (currentTheme() === theme) return
      theme = currentTheme()
      const now = performance.now()
      switches = [...switches.filter((time) => now - time < JUMP_WINDOW), now]
      if (switches.length < JUMP_SWITCHES) return
      switches = []
      jumped.current = true
      gameRef.current?.goTo(HARDEST_LEVEL)
      setStatus("jumped")
    })
  }, [gameRef])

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

  const actions: Record<Exclude<Status, "playing" | "looking">, () => void> = {
    ready: () => begin(progress.level),
    intro: play,
    won: () => {
      gameRef.current?.next()
      begin(progress.level + 1)
    },
    stuck: () => setStatus("looking"),
    jumped: play,
  }

  const inLevel = status === "playing" || status === "stuck" || status === "looking"
  const feature = status === "intro" ? introOf(progress.level) : null
  const screen =
    status === "ready" ? READY
    : status === "won" ? won(progress.level, wonMoves)
    : status === "stuck" ? STUCK
    : status === "jumped" ? JUMPED
    : feature ? intro(feature)
    : null

  return (
    <GameView
      title={meta.title}
      canvasRef={canvasRef}
      center={
        <GameStats>
          {progress.level >= HARDEST_LEVEL ? (
            <GameStat icon={Skull} label={t("levelHardest", { n: progress.level })}>{progress.level}</GameStat>
          ) : (
            <GameStat icon={Flag} label={t("level", { n: progress.level })}>{progress.level}</GameStat>
          )}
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
        </>
      }
    >
      {status === "playing" && progress.hint && (
        <p className="pointer-events-none absolute inset-x-6 bottom-6 pb-safe-bottom text-center text-sm text-muted-foreground">
          {t(progress.hint === "select" ? "hintSelect" : "hintPour")}
        </p>
      )}
      {screen && status !== "playing" && status !== "looking" && (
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
