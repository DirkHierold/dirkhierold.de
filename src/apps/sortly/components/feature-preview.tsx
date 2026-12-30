import { useEffect, useRef } from "react"

import { drawArrow, drawTube, tubeHeight, TUBE_WIDTH, type TubeLook } from "@/apps/sortly/draw"
import type { Feature } from "@/apps/sortly/levels"
import { gamePalette, onThemeChange } from "@/game/palette"

const [Y, R, B, G, P] = [0, 1, 2, 3, 4]

/** Layers bottom first; `hidden` and `keys` (layer → key colour) by layer index. */
function look(
  colors: number[],
  extra: Partial<TubeLook> = {},
  { hidden = [], keys = {} }: { hidden?: number[]; keys?: Record<number, number> } = {}
): TubeLook {
  return {
    segments: colors.map((color, index) => ({ color, hidden: hidden.includes(index), amount: 1, key: keys[index] })),
    capacity: 4, ice: 0, lock: null, sealed: false, cork: 0, flash: 0, vault: null, doors: 1, fixed: false, ...extra,
  }
}

type Item = TubeLook | "arrow"

/** Before and after, drawn with the game's own phials. */
const SCENES: Record<Feature, Item[]> = {
  hidden: [look([Y, Y, B, R], {}, { hidden: [0, 2] }), "arrow", look([Y, Y, B], {}, { hidden: [0] })],
  ice: [look([G, Y, R], { ice: 3 }), "arrow", look([G, Y, R], { ice: 1 }), "arrow", look([G, Y, R])],
  small: [look([R, B], { capacity: 2 }), look([Y, G, B], { capacity: 3 }), look([R, B, Y, G])],
  lock: [look([Y, P, G], { lock: B }), look([B, B, B, B], { sealed: true, cork: 1 }), "arrow", look([Y, P, G])],
  key: [
    look([G, Y], {}, { keys: { 1: P } }), look([P, P], { vault: P }), "arrow", look([G]), look([P, P], { vault: P, doors: 0.25 }),
  ],
  fixed: [look([R, Y]), look([], { fixed: true }), "arrow", look([R]), look([Y], { fixed: true })],
}

const ARROW_WIDTH = 28
const GAP = 14
/** Room above the phials for corks and locks. */
const TOP = 16

export function FeaturePreview({ feature }: { feature: Feature }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const items = SCENES[feature]
    const width = items.reduce((sum, item) => sum + (item === "arrow" ? ARROW_WIDTH : TUBE_WIDTH), 0) + GAP * (items.length - 1)
    const height = TOP + Math.max(...items.map((item) => (item === "arrow" ? 0 : tubeHeight(item.capacity)))) + 8
    const scale = 0.8

    const draw = () => {
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(width * scale * ratio)
      canvas.height = Math.round(height * scale * ratio)
      canvas.style.width = `${width * scale}px`
      canvas.style.height = `${height * scale}px`
      ctx.setTransform(ratio * scale, 0, 0, ratio * scale, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const palette = gamePalette()
      const bottom = height - 8
      let x = 0
      for (const item of items) {
        if (item === "arrow") {
          drawArrow(ctx, x + ARROW_WIDTH / 2, bottom - 70, palette.trail)
          x += ARROW_WIDTH + GAP
          continue
        }
        drawTube(ctx, item, { x: x + TUBE_WIDTH / 2, y: bottom - tubeHeight(item.capacity) }, 0, 1, palette)
        x += TUBE_WIDTH + GAP
      }
    }
    draw()
    return onThemeChange(draw)
  }, [feature])

  return <canvas ref={canvasRef} className="mx-auto block" aria-hidden="true" />
}
