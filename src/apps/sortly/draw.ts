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

/** One band of liquid; `amount` counts layers and may be a fraction while it is poured; `key` is a key's colour inside it. */
export type Segment = { color: number; hidden: boolean; amount: number; key?: number }

export type TubeLook = {
  segments: Segment[]
  capacity: number
  ice: number
  /** The lock's colour while the tube is locked. */
  lock: number | null
  sealed: boolean
  /** 0 → 1 while the cork pops in. */
  cork: number
  /** 1 → 0 after a hidden layer shows its colour. */
  flash: number
  /** The vault's colour while its doors are (still) there; null = no vault. */
  vault: number | null
  /** 1 = doors closed → 0 = slid open. */
  doors: number
  /** Stands in a holder. */
  fixed: boolean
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
export function liquidTop(look: Pick<TubeLook, "segments" | "capacity">): number {
  const filled = look.segments.reduce((sum, segment) => sum + segment.amount, 0)
  return tubeHeight(look.capacity) - BOTTOM - filled * LAYER_HEIGHT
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
  const h = tubeHeight(look.capacity)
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
    const height = segment.amount * LAYER_HEIGHT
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
      drawKey(ctx, TUBE_WIDTH / 2, y + height / 2, palette.liquids[segment.key] ?? palette.block)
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

  if (look.sealed && look.cork > 0) drawCork(ctx, look, h, palette)
  if (look.lock !== null) drawLock(ctx, palette.liquids[look.lock] ?? palette.block, h)
  if (look.fixed) drawStand(ctx, h, palette)
  if (look.vault !== null && look.doors > 0) drawVault(ctx, palette.liquids[look.vault] ?? palette.block, look.doors, h, palette, dark)
  ctx.restore()
}

/** A round chip in the key's colour with a key on it; also flies to its vault. */
export function drawKey(ctx: CanvasRenderingContext2D, x: number, y: number, hex: string, radius = 12): void {
  ctx.save()
  ctx.translate(x, y)
  const chip = ctx.createRadialGradient(-radius * 0.3, -radius * 0.35, 1, 0, 0, radius)
  chip.addColorStop(0, mix(hex, WHITE, 0.5))
  chip.addColorStop(0.6, mix(hex, hex, 0))
  chip.addColorStop(1, mix(hex, BLACK, 0.2))
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)"
  ctx.beginPath()
  ctx.arc(0, 0, radius + 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = chip
  ctx.beginPath()
  ctx.arc(0, 0, radius, 0, Math.PI * 2)
  ctx.fill()
  // Bow, shaft and two teeth.
  const k = radius / 12
  ctx.strokeStyle = BLACK
  ctx.lineWidth = 2.2 * k
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.arc(-4 * k, 0, 3.6 * k, 0, Math.PI * 2)
  ctx.moveTo(-0.4 * k, 0)
  ctx.lineTo(7 * k, 0)
  ctx.moveTo(4 * k, 0)
  ctx.lineTo(4 * k, 3.5 * k)
  ctx.moveTo(7 * k, 0)
  ctx.lineTo(7 * k, 3.5 * k)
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

/** Two frosted doors with a band and a keyhole in the key's colour; they slide apart as `doors` goes to 0. */
function drawVault(ctx: CanvasRenderingContext2D, hex: string, doors: number, h: number, palette: GamePalette, dark: boolean): void {
  const left = -8
  const top = -14
  const width = TUBE_WIDTH + 16
  const height = h + 20
  const half = width / 2
  const slide = (1 - doors) * half * 0.9
  const plate = ctx.createLinearGradient(0, top, width, top + height)
  plate.addColorStop(0, mix(palette.surface, WHITE, dark ? 0.08 : 0.6))
  plate.addColorStop(1, mix(palette.surface, BLACK, dark ? 0.1 : 0.08))
  ctx.save()
  ctx.globalAlpha = 0.45 + 0.55 * doors
  for (const side of [-1, 1] as const) {
    const x = side < 0 ? left - slide : left + half + slide
    ctx.fillStyle = plate
    ctx.beginPath()
    ctx.roundRect(x, top, half, height, side < 0 ? [10, 0, 0, 10] : [0, 10, 10, 0])
    ctx.fill()
    ctx.strokeStyle = dark ? "rgba(255, 255, 255, 0.14)" : "rgba(0, 0, 0, 0.1)"
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = hex
    ctx.beginPath()
    ctx.roundRect(x, top, half, 4, side < 0 ? [10, 0, 0, 0] : [0, 10, 0, 0])
    ctx.fill()
    // A soft shine across the frosted glass.
    ctx.fillStyle = dark ? "rgba(255, 255, 255, 0.05)" : "rgba(255, 255, 255, 0.5)"
    ctx.fillRect(x + 6, top + 14, 4, height - 34)
  }
  ctx.restore()
  if (doors < 1) return
  // Keyhole.
  const cx = TUBE_WIDTH / 2
  const cy = h * 0.46
  const chip = ctx.createRadialGradient(cx - 5, cy - 5, 1, cx, cy, 17)
  chip.addColorStop(0, mix(hex, WHITE, 0.5))
  chip.addColorStop(0.6, mix(hex, hex, 0))
  chip.addColorStop(1, mix(hex, BLACK, 0.2))
  ctx.fillStyle = chip
  ctx.beginPath()
  ctx.arc(cx, cy, 17, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = BLACK
  ctx.lineWidth = 3
  ctx.lineCap = "round"
  ctx.beginPath()
  ctx.arc(cx, cy - 2.5, 3.5, 0, Math.PI * 2)
  ctx.moveTo(cx, cy + 1)
  ctx.lineTo(cx, cy + 8)
  ctx.stroke()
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

function drawCork(ctx: CanvasRenderingContext2D, look: TubeLook, h: number, palette: GamePalette): void {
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
  const faceY = h - BOTTOM - filled * LAYER_HEIGHT + 12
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

function drawLock(ctx: CanvasRenderingContext2D, hex: string, h: number): void {
  const y = h * 0.46
  const band = ctx.createLinearGradient(0, y, 0, y + 16)
  band.addColorStop(0, mix(hex, WHITE, 0.35))
  band.addColorStop(0.55, mix(hex, hex, 0))
  band.addColorStop(1, mix(hex, BLACK, 0.2))
  ctx.fillStyle = band
  roundRect(ctx, -6, y, TUBE_WIDTH + 12, 16, 5)
  ctx.fill()
  const cx = TUBE_WIDTH / 2
  const cy = y + 8
  const chip = ctx.createRadialGradient(cx - 5, cy - 5, 1, cx, cy, 15)
  chip.addColorStop(0, mix(hex, WHITE, 0.5))
  chip.addColorStop(0.6, mix(hex, hex, 0))
  chip.addColorStop(1, mix(hex, BLACK, 0.2))
  ctx.fillStyle = chip
  ctx.beginPath()
  ctx.arc(cx, cy, 15, 0, Math.PI * 2)
  ctx.fill()
  // Padlock.
  ctx.strokeStyle = BLACK
  ctx.fillStyle = BLACK
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.arc(cx, cy - 2, 4, Math.PI, 0)
  ctx.stroke()
  roundRect(ctx, cx - 6, cy - 2, 12, 9, 2)
  ctx.fill()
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
