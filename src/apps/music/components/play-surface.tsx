import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from "react"

import { cn } from "@/lib/utils"

interface PlaySurfaceProps {
  /** A finger went down on (or slid onto) the element with `data-play={key}`. */
  onDown: (key: string) => void
  onUp: (key: string) => void
  className?: string
  children: (pressed: ReadonlySet<string>) => ReactNode
}

const keyAt = (x: number, y: number) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-play]")?.dataset.play ?? null

/**
 * One touch surface for every instrument: each finger plays the element under it, and sliding on
 * to the next key, string or tine plays that one (a glissando, or a flute's legato).
 * Keyboard users press the buttons with Enter or Space.
 */
export function PlaySurface({ onDown, onUp, className, children }: PlaySurfaceProps) {
  const fingers = useRef(new Map<number, string>())
  const [pressed, setPressed] = useState<ReadonlySet<string>>(new Set())
  const sync = () => setPressed(new Set(fingers.current.values()))

  const move = (pointer: number, key: string | null) => {
    const old = fingers.current.get(pointer)
    if (old === key) return
    if (old !== undefined) onUp(old)
    if (key === null) fingers.current.delete(pointer)
    else {
      fingers.current.set(pointer, key)
      onDown(key)
    }
    sync()
  }

  const down = (event: PointerEvent<HTMLDivElement>) => {
    const key = keyAt(event.clientX, event.clientY)
    if (key === null) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    move(event.pointerId, key)
  }

  const slide = (event: PointerEvent<HTMLDivElement>) => {
    if (fingers.current.has(event.pointerId)) move(event.pointerId, keyAt(event.clientX, event.clientY))
  }

  const up = (event: PointerEvent<HTMLDivElement>) => move(event.pointerId, null)

  const keyboard = (event: MouseEvent<HTMLDivElement>) => {
    if (event.detail !== 0) return
    const key = (event.target as HTMLElement).closest<HTMLElement>("[data-play]")?.dataset.play
    if (key === undefined) return
    onDown(key)
    setTimeout(() => onUp(key), 300)
  }

  return (
    <div
      className={cn("touch-none select-none", className)}
      onPointerDown={down}
      onPointerMove={slide}
      onPointerUp={up}
      onPointerCancel={up}
      onClick={keyboard}
    >
      {children(pressed)}
    </div>
  )
}
