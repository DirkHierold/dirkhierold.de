import { Music, VolumeX } from "lucide-react"
import { useEffect, useRef, type ReactNode, type RefObject } from "react"

import { AppHeader } from "@/components/app-header"
import { Button } from "@/components/ui/button"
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
  /** Page colour around the canvas. */
  background: string
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Scores and buttons in a row between header and field. */
  toolbar?: ReactNode
  /** Overlays above the field. */
  children?: ReactNode
}

/** A full-screen canvas game below the header. */
export function GameView({ title, background, canvasRef, toolbar, children }: GameViewProps) {
  useDocumentMeta({ title })
  return (
    <div className="game-surface pt-safe-top" style={{ background }}>
      <AppHeader title={title} />
      {toolbar && <div className="flex flex-wrap items-center justify-center gap-2 p-2">{toolbar}</div>}
      <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
        <canvas ref={canvasRef} className="block" />
        {children}
      </main>
    </div>
  )
}

/** Scores and other values of the running game. */
export function GameStats({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-9 items-center gap-4 rounded-lg bg-background/80 px-4 text-sm font-medium whitespace-nowrap tabular-nums">
      {children}
    </div>
  )
}

export function MusicButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  const Icon = on ? Music : VolumeX
  return (
    <Button
      variant="outline"
      aria-pressed={on}
      onClick={(event) => {
        // Give the space bar back to the game.
        event.currentTarget.blur()
        onToggle()
      }}
    >
      <Icon data-icon="inline-start" />
      {t("music")}
    </Button>
  )
}
