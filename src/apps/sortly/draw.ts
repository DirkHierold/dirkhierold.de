import type { GamePalette } from "@/game/palette"

/** A phial is designed at this width; its height depends on how many layers it holds. */
export const TUBE_WIDTH = 56
export const LAYER_HEIGHT = 32
/** Room above the liquid: the neck only, so a full phial looks full (the liquid reaches into the shoulders). */
const NECK = 22
const BOTTOM = 4

export function tubeHeight(capacity: number): number {
  return capacity * LAYER_HEIGHT + NECK + BOTTOM
}

/** A tall phial stretches its layers, so it looks full once it holds all it can. */
function layerHeightOf(look: Pick<TubeLook, "capacity" | "height">): number {
  return look.height === undefined ? LAYER_HEIGHT : (look.height - NECK - BOTTOM) / look.capacity
}

/** One band of liquid; `amount` counts layers and may be a fraction while it is poured; `key` is a key's colour inside it. */
export type Segment = { color: number; hidden: boolean; amount: number; key?: number }

export type TubeLook = {
  segments: Segment[]
  capacity: number
  ice: number
  /** The colour on the cloth around the tube while it is locked: the cloth hides all but the bottom layer. */
  lock: number | null
  sealed: boolean
  /** 0 → 1 while the cork pops in. */
  cork: number
  /** 1 → 0 after a hidden layer shows its colour. */
  flash: number
  /** The cabinet's colour while its doors are (still) there; null = none. The game draws cabinets itself, as one may cover several phials. */
  vault: number | null
  /** 1 = doors closed → 0 = slid open. */
  doors: number
  /** Stands in a holder. */
  fixed: boolean
  /** The phial's height in design units, if it is taller than its capacity needs (the tall fixed phial). */
  height?: number
}

type Rgb = [number, number, number]

function rgbOf(hex: string): Rgb {
  const value = parseInt(hex.slice(1, 7), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

/** Mixes a colour towards another one (t = 0: unchanged, 1: the other one). */
export function mix(hex: string, other: string, t: number, alpha = 1): string {
  const a = rgbOf(hex)
  const b = rgbOf(other)
  const [r, g, bl] = a.map((value, index) => Math.round(value + ((b[index] ?? 0) - value) * t))
  return `rgba(${r}, ${g}, ${bl}, ${alpha})`
}

const WHITE = "#ffffff"
const BLACK = "#000000"

function isDark(palette: GamePalette): boolean {
  return rgbOf(palette.background)[0] < 128
}

/** The phial's outline: narrow neck, round shoulders, round bottom. */
function phialPath(ctx: CanvasRenderingContext2D, height: number): void {
  const w = TUBE_WIDTH
  const half = w / 2
  const h = height
  ctx.beginPath()
  ctx.moveTo(half - 11, 2)
  ctx.lineTo(half + 11, 2)
  ctx.lineTo(half + 11, 12)
  ctx.bezierCurveTo(half + 11, 20, w - 1, 18, w - 1, 34)
  ctx.lineTo(w - 1, h - 24)
  ctx.bezierCurveTo(w - 1, h - 6, w - 12, h, half, h)
  ctx.bezierCurveTo(12, h, 1, h - 6, 1, h - 24)
  ctx.lineTo(1, 34)
  ctx.bezierCurveTo(1, 18, half - 11, 20, half - 11, 12)
  ctx.closePath()
}

function liquidGradient(ctx: CanvasRenderingContext2D, hex: string): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, 0, TUBE_WIDTH, 0)
  gradient.addColorStop(0, mix(hex, BLACK, 0.22))
  gradient.addColorStop(0.28, mix(hex, hex, 0))
  gradient.addColorStop(0.48, mix(hex, WHITE, 0.35))
  gradient.addColorStop(0.66, mix(hex, hex, 0))
  gradient.addColorStop(1, mix(hex, BLACK, 0.28))
  return gradient
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

/** The surface of the liquid at the top of a tube, in the tube's own units (for the pouring stream). */
export function liquidTop(look: Pick<TubeLook, "segments" | "capacity" | "height">): number {
  const filled = look.segments.reduce((sum, segment) => sum + segment.amount, 0)
  return (look.height ?? tubeHeight(look.capacity)) - BOTTOM - filled * layerHeightOf(look)
}

/**
 * Draws a phial with its top centre (the mouth) at `mouth`, turned by `angle` around it,
 * `scale` game units per design unit.
 */
export function drawTube(
  ctx: CanvasRenderingContext2D,
  look: TubeLook,
  mouth: { x: number; y: number },
  angle: number,
  scale: number,
  palette: GamePalette
): void {
  const dark = isDark(palette)
  const h = look.height ?? tubeHeight(look.capacity)
  const layerHeight = layerHeightOf(look)
  const top = look.segments[look.segments.length - 1]
  const topColor = top ? (palette.liquids[top.color] ?? palette.block) : palette.block
  ctx.save()
  ctx.translate(mouth.x, mouth.y)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.translate(-TUBE_WIDTH / 2, 0)

  if (!dark && angle === 0) {
    const shadow = ctx.createRadialGradient(TUBE_WIDTH / 2, h + 2, 0, TUBE_WIDTH / 2, h + 2, TUBE_WIDTH / 2)
    shadow.addColorStop(0, "rgba(0, 0, 0, 0.16)")
    shadow.addColorStop(1, "rgba(0, 0, 0, 0)")
    ctx.fillStyle = shadow
    ctx.fillRect(0, h - 6, TUBE_WIDTH, 16)
  }

  // Glass, glowing in the liquid's colour once the tube is done.
  phialPath(ctx, h)
  if (look.sealed) {
    ctx.save()
    ctx.shadowColor = mix(topColor, topColor, 0, dark ? 0.8 : 0.6)
    ctx.shadowBlur = 16 * scale * look.cork
    ctx.fillStyle = mix(topColor, topColor, 0, 0.25)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = mix(palette.foreground, palette.foreground, 0, dark ? 0.08 : 0.045)
  ctx.fill()

  // Liquid, inside the glass.
  ctx.save()
  phialPath(ctx, h)
  ctx.clip()
  let y = h - BOTTOM
  look.segments.forEach((segment, index) => {
    const height = segment.amount * layerHeight
    if (height <= 0) return
    y -= height
    const hex = segment.hidden ? palette.block : (palette.liquids[segment.color] ?? palette.block)
    ctx.fillStyle = liquidGradient(ctx, hex)
    ctx.fillRect(0, y, TUBE_WIDTH, height + 0.5)
    const isTop = index === look.segments.length - 1
    if (isTop) {
      ctx.fillStyle = mix(hex, WHITE, 0.45)
      ctx.fillRect(0, y, TUBE_WIDTH, Math.min(4, height))
      if (!segment.hidden && height > 14) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
        for (const [bx, by, br] of [[0.36, 12, 2.5], [0.6, 20, 1.6]] as const) {
          if (by + br < height) {
            ctx.beginPath()
            ctx.arc(TUBE_WIDTH * bx, y + by, br, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      if (look.flash > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * look.flash})`
        ctx.fillRect(0, y, TUBE_WIDTH, height)
      }
    }
    if (segment.key !== undefined && height > 20) {
      drawKey(ctx, TUBE_WIDTH / 2, y + height / 2, palette.liquids[segment.key] ?? palette.block, 30)
    }
    // Under ice the snowflake and the count are enough.
    else if (segment.hidden && height > 20 && look.ice === 0) {
      ctx.fillStyle = palette.foreground
      ctx.font = "700 17px 'Inter Variable', Inter, sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText("?", TUBE_WIDTH / 2, y + height / 2 + 1)
    }
  })
  if (look.ice > 0) drawIce(ctx, look.ice, h, palette, dark)
  ctx.restore()

  // Edge, shine and rim on top of the liquid.
  phialPath(ctx, h)
  ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.28)" : "rgba(0, 0, 0, 0.16)"
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = dark ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.7)"
  roundRect(ctx, 9, 38, 5, Math.max(20, h - 68), 2.5)
  ctx.fill()
  ctx.fillStyle = dark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.14)"
  roundRect(ctx, TUBE_WIDTH / 2 - 14, -2, 28, 7, 3.5)
  ctx.fill()

  if (look.sealed && look.cork > 0) drawCork(ctx, look, h, layerHeight, palette)
  if (look.lock !== null) drawCloth(ctx, palette.liquids[look.lock] ?? palette.block, h, layerHeight, palette, dark)
  if (look.fixed) drawStand(ctx, h, palette)
  ctx.restore()
  if (look.vault !== null && look.doors > 0) {
    const width = (TUBE_WIDTH + 16) * scale
    drawCabinet(ctx, { x: mouth.x - width / 2, y: mouth.y - 14 * scale, width, height: (h + 20) * scale }, palette.liquids[look.vault] ?? palette.block, look.doors, scale, palette)
  }
}

/** A key in the given colour with a white outline, `width` long; it sits in its layer and flies to its cabinet. */
export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, width = 30): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-0.2)
  const k = width / 36
  ctx.scale(k, k)
  ctx.translate(-16, -10)
  // Bow with a hole, shaft and two teeth.
  const path = new Path2D()
  path.arc(8, 10, 6.5, 0, Math.PI * 2)
  path.moveTo(10.4, 10)
  path.arc(8, 10, 2.4, 0, Math.PI * 2, true)
  path.rect(14, 8, 20, 4)
  path.rect(29.6, 12, 3.4, 5)
  path.rect(24.4, 12, 3.4, 3.6)
  ctx.lineJoin = "round"
  ctx.strokeStyle = WHITE
  ctx.lineWidth = 3
  ctx.stroke(path)
  const metal = ctx.createLinearGradient(0, 3, 0, 17)
  metal.addColorStop(0, mix(hex, WHITE, 0.3))
  metal.addColorStop(1, mix(hex, BLACK, 0.15))
  ctx.fillStyle = metal
  ctx.fill(path, "evenodd")
  ctx.restore()
}

/** A padlock in the given colour with a white outline, `width` wide, centred on x, y. */
function drawPadlock(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, width: number): void {
  ctx.save()
  ctx.translate(x, y)
  const k = width / 32
  ctx.scale(k, k)
  ctx.translate(-20, -24)
  ctx.lineCap = "round"
  const shackle = () => {
    ctx.beginPath()
    ctx.moveTo(11, 22)
    ctx.lineTo(11, 14)
    ctx.arc(20, 14, 9, Math.PI, 0)
    ctx.lineTo(29, 22)
  }
  shackle()
  ctx.strokeStyle = WHITE
  ctx.lineWidth = 9
  ctx.stroke()
  shackle()
  ctx.strokeStyle = mix(hex, BLACK, 0.1)
  ctx.lineWidth = 5
  ctx.stroke()
  const body = ctx.createLinearGradient(0, 20, 0, 44)
  body.addColorStop(0, mix(hex, WHITE, 0.25))
  body.addColorStop(1, mix(hex, BLACK, 0.15))
  ctx.fillStyle = body
  roundRect(ctx, 4, 20, 32, 24, 6)
  ctx.fill()
  ctx.strokeStyle = WHITE
  ctx.lineWidth = 2.6
  ctx.stroke()
  ctx.fillStyle = BLACK
  ctx.beginPath()
  ctx.arc(20, 30, 3.4, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillRect(18.5, 31, 3, 7)
  ctx.restore()
}

/**
 * A grey cabinet that hides what is inside, around `box` (game units), with a big padlock in its key's colour;
 * its two doors slide apart and fade as `doors` goes from 1 to 0.
 */
export function drawCabinet(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; width: number; height: number },
  hex: string,
  doors: number,
  scale: number,
  palette: GamePalette
): void {
  const dark = isDark(palette)
  const half = box.width / 2
  const slide = (1 - doors) * half * 0.8
  const fill = ctx.createLinearGradient(0, box.y, 0, box.y + box.height)
  fill.addColorStop(0, mix(palette.surface, WHITE, dark ? 0.12 : 0.5))
  fill.addColorStop(1, mix(palette.surface, BLACK, dark ? 0.15 : 0.1))
  const radius = 10 * scale
  ctx.save()
  ctx.globalAlpha = doors
  for (const side of [-1, 1] as const) {
    const x = side < 0 ? box.x - slide : box.x + half + slide
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, box.y, half, box.height, side < 0 ? [radius, 0, 0, radius] : [0, radius, radius, 0])
    ctx.fill()
    ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.2)" : "rgba(0, 0, 0, 0.16)"
    ctx.lineWidth = 1.5 * scale
    ctx.stroke()
    // A panel inset on each door.
    ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.07)" : "rgba(255, 255, 255, 0.8)"
    ctx.lineWidth = 2 * scale
    ctx.beginPath()
    ctx.roundRect(x + 6 * scale, box.y + 8 * scale, half - 12 * scale, box.height - 16 * scale, 5 * scale)
    ctx.stroke()
  }
  ctx.restore()
  if (doors >= 1) drawPadlock(ctx, box.x + half, box.y + box.height * 0.5, hex, 34 * scale)
}

/**
 * A cloth wrapped around the phial: it hides all but the bottom layer and shows a phial in the colour
 * that has to be sorted before it falls away.
 */
function drawCloth(ctx: CanvasRenderingContext2D, hex: string, h: number, layerHeight: number, palette: GamePalette, dark: boolean): void {
  const bottom = h - BOTTOM - layerHeight
  const fill = ctx.createLinearGradient(-3, 0, TUBE_WIDTH + 3, 0)
  // In the dark the cloth is a light grey, so it stands out from the black background.
  fill.addColorStop(0, mix(palette.surface, WHITE, dark ? 0.22 : 0, 1))
  fill.addColorStop(0.4, mix(palette.surface, WHITE, dark ? 0.4 : 0.6))
  fill.addColorStop(1, mix(palette.surface, dark ? WHITE : BLACK, dark ? 0.16 : 0.14))
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(-3, -4, TUBE_WIDTH + 6, bottom + 4, [20, 20, 8, 8])
  ctx.fill()
  // Folds and a hem.
  ctx.fillStyle = dark ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.08)"
  for (const at of [0.3, 0.62]) ctx.fillRect(5, bottom * at, TUBE_WIDTH - 10, 2)
  ctx.fillRect(-3, bottom - 6, TUBE_WIDTH + 6, 6)
  // The colour to sort: a small phial on a soft chip.
  const cx = TUBE_WIDTH / 2
  const cy = bottom * 0.46
  ctx.fillStyle = dark ? "rgba(0, 0, 0, 0.3)" : "rgba(0, 0, 0, 0.06)"
  roundRect(ctx, cx - 15, cy - 22, 30, 44, 15)
  ctx.fill()
  ctx.save()
  ctx.translate(cx - 8, cy - 15)
  ctx.beginPath()
  ctx.moveTo(5.5, 1)
  ctx.lineTo(10.5, 1)
  ctx.lineTo(10.5, 7)
  ctx.bezierCurveTo(10.5, 8, 15, 9.4, 15, 13.5)
  ctx.lineTo(15, 26)
  ctx.arcTo(15, 29, 12, 29, 3)
  ctx.lineTo(4, 29)
  ctx.arcTo(1, 29, 1, 26, 3)
  ctx.lineTo(1, 13.5)
  ctx.bezierCurveTo(1, 9.4, 5.5, 8, 5.5, 7)
  ctx.closePath()
  ctx.fillStyle = hex
  ctx.fill()
  ctx.strokeStyle = WHITE
  ctx.lineWidth = 1.8
  ctx.lineJoin = "round"
  ctx.stroke()
  ctx.restore()
}

/** A metal holder around the bottom: this phial stays where it is. */
function drawStand(ctx: CanvasRenderingContext2D, h: number, palette: GamePalette): void {
  const metal = ctx.createLinearGradient(0, h - 50, 0, h + 8)
  metal.addColorStop(0, mix(palette.block, WHITE, 0.45))
  metal.addColorStop(1, mix(palette.block, BLACK, 0.25))
  ctx.fillStyle = metal
  roundRect(ctx, -7, h - 50, 6, 44, 3)
  ctx.fill()
  roundRect(ctx, TUBE_WIDTH + 1, h - 50, 6, 44, 3)
  ctx.fill()
  roundRect(ctx, -10, h - 8, TUBE_WIDTH + 20, 16, 5)
  ctx.fill()
  ctx.fillStyle = "rgba(255, 255, 255, 0.35)"
  ctx.fillRect(-8, h - 8, TUBE_WIDTH + 16, 3)
}

function drawIce(ctx: CanvasRenderingContext2D, ice: number, h: number, palette: GamePalette, dark: boolean): void {
  const gradient = ctx.createLinearGradient(0, 0, TUBE_WIDTH, h)
  gradient.addColorStop(0, mix(palette.ice, WHITE, 0.6, dark ? 0.6 : 0.92))
  gradient.addColorStop(1, mix(palette.ice, palette.ice, 0, dark ? 0.4 : 0.75))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, TUBE_WIDTH, h)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)"
  ctx.lineCap = "round"
  for (const [x1, y1, x2, y2, width] of [[12, 0.3, 44, 0.18, 3], [18, 0.78, 38, 0.7, 2]] as const) {
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x1, h * y1)
    ctx.lineTo(x2, h * y2)
    ctx.stroke()
  }
  // A snowflake and the moves left.
  const cx = TUBE_WIDTH / 2
  const cy = h / 2 - 8
  ctx.strokeStyle = palette.foreground
  ctx.lineWidth = 2
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(cx - Math.cos(a) * 10, cy - Math.sin(a) * 10)
    ctx.lineTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10)
    ctx.stroke()
  }
  ctx.fillStyle = palette.foreground
  ctx.font = "700 18px 'Inter Variable', Inter, sans-serif"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  ctx.fillText(String(ice), cx, cy + 24)
}

function drawCork(ctx: CanvasRenderingContext2D, look: TubeLook, h: number, layerHeight: number, palette: GamePalette): void {
  // Pops in with a little overshoot.
  const t = look.cork
  const pop = t < 1 ? 1 + Math.sin(t * Math.PI) * 0.25 : 1
  const width = 26 * pop
  const height = 16 * pop
  const gradient = ctx.createLinearGradient(0, -12, 0, 4)
  gradient.addColorStop(0, mix(palette.cork, WHITE, 0.3))
  gradient.addColorStop(1, mix(palette.cork, BLACK, 0.12))
  ctx.globalAlpha = Math.min(1, t * 3)
  ctx.fillStyle = gradient
  roundRect(ctx, TUBE_WIDTH / 2 - width / 2, -12 - (height - 16) / 2, width, height, 4)
  ctx.fill()
  ctx.globalAlpha = 1
  // The smile of every character in these games, on the top layer.
  const filled = look.segments.reduce((sum, segment) => sum + segment.amount, 0)
  const faceY = h - BOTTOM - filled * layerHeight + 12
  ctx.fillStyle = palette.face
  ctx.strokeStyle = palette.face
  for (const x of [TUBE_WIDTH / 2 - 6, TUBE_WIDTH / 2 + 6]) {
    ctx.beginPath()
    ctx.arc(x, faceY, 2.8, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineWidth = 2
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.arc(TUBE_WIDTH / 2, faceY + 2, 7, Math.PI * 0.2, Math.PI * 0.8)
  ctx.stroke()
}

/** A chevron that bounces up and down: "tap here". `time` in seconds. */
export function drawPointer(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, scale: number, color: string) {
  const bounce = Math.sin(time * 6) * 5 * scale
  ctx.save()
  ctx.translate(x, y + bounce)
  ctx.scale(scale, scale)
  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.moveTo(-10, -10)
  ctx.lineTo(0, 0)
  ctx.lineTo(10, -10)
  ctx.stroke()
  ctx.restore()
}

/** A plain arrow to the right, for the feature cards. */
export function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  ctx.beginPath()
  ctx.moveTo(x - 8, y)
  ctx.lineTo(x + 8, y)
  ctx.moveTo(x + 2, y - 6)
  ctx.lineTo(x + 8, y)
  ctx.lineTo(x + 2, y + 6)
  ctx.stroke()
  ctx.restore()
}
