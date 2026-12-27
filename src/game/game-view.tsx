import { Volume2, VolumeX, type LucideIcon } from "lucide-react"
import { useEffect, useRef, type MouseEvent, type ReactNode, type RefObject } from "react"

import { AppHeader } from "@/components/app-header"
import { Button } from "@/components/ui/button"
import type { SoundSetting } from "@/game/music"
import { useDocumentMeta } from "@/hooks/use-document-meta"
import { t } from "@/lib/messages"

/** Creates the game once the canvas exists and disposes it on unmount; `create` is only read on mount. */
export function useGame<Game extends { dispose: () => void }>(create: (canvas: HTMLCanvasElement) => Game) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameRef = useRef<Game | null>(null)
  const createRef = useRef(create)

  useEffect(() => {
    if (!canvasRef.current) return
    const game = createRef.current(canvasRef.current)
    gameRef.current = game
    return () => {
      game.dispose()
      gameRef.current = null
    }
  }, [])

  return { canvasRef, gameRef }
}

type GameViewProps = {
  title: string
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Where the header's back arrow leads (see AppHeader), e.g. a handler back to the game's menu. */
  back?: string | (() => void)
  /** Scores in the middle of the header (see GameStats). */
  center?: ReactNode
  /** Icon buttons on the right of the header, before the theme toggle. */
  end?: ReactNode
  /** Overlays above the field. */
  children?: ReactNode
}

/**
 * A full-screen canvas game below the header, in the theme's background (colours from `@/game/palette`).
 * The field lies in a thin rounded frame.
 */
export function GameView({ title, canvasRef, back, center, end, children }: GameViewProps) {
  useDocumentMeta({ title })
  return (
    <div className="game-surface pt-safe-top">
      <AppHeader title={title} back={back} center={center} end={end} />
      <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-2.5">
        <canvas ref={canvasRef} className="box-content block rounded-md border-2 border-border" />
        {children}
      </main>
    </div>
  )
}

/** Values of the running game, in the header's centre. */
export function GameStats({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-3 text-sm font-medium whitespace-nowrap tabular-nums">{children}</div>
}

type GameStatProps = {
  icon: LucideIcon
  /** The full text for screen readers. */
  label: string
  /** Smaller, e.g. for two values stacked in the header (see Balancly's best times). */
  compact?: boolean
  children: ReactNode
}

/** One value with its icon. */
export function GameStat({ icon: Icon, label, compact = false, children }: GameStatProps) {
  return (
    <span className={compact ? "flex items-center gap-1 text-[11px] leading-tight" : "flex items-center gap-1.5"} aria-label={label}>
      <Icon className={compact ? "size-3 text-muted-foreground" : "size-4 text-muted-foreground"} aria-hidden="true" />
      {children}
    </span>
  )
}

/** Keeps the space bar for the game after a click. */
function blurAfter(action: () => void) {
  return (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.blur()
    action()
  }
}

/** The games' one sound switch (see `useGameMusic` / `useSoundSetting` in `@/game/music`). */
export function MusicButton({ on, toggle }: SoundSetting) {
  const Icon = on ? Volume2 : VolumeX
  return (
    <Button variant="outline" size="icon" aria-pressed={on} aria-label={t("sound")} onClick={blurAfter(toggle)}>
      <Icon />
    </Button>
  )
}
