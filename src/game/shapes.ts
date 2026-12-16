import type { Body, Rect } from "@/game/math"

/** A square or round character that looks to the right, or to the left when flipped. */
export type Character = Body & { flip: boolean }

const OUTLINE = "#000"
/** Characters are designed at this size and scaled from there. */
export const DESIGN_SIZE = 50

const PLAYER_COLOR = "#ffffcc"
const TARGET_COLOR = "#ffff00"
const ENEMY_COLOR = "#ff6666"
const HURT_COLOR = "#ff0000"

const radians = (degrees: number) => (degrees * Math.PI) / 180

/** Turns a character towards another one; it keeps its direction while they are above each other. */
export function lookAt(character: Character, other: Body): void {
  const gap = (character.size + other.size) / 2
  if (other.x - character.x > gap) character.flip = false
  else if (character.x - other.x > gap) character.flip = true
}

function drawCharacter(ctx: CanvasRenderingContext2D, character: Character, drawDesign: () => void): void {
  const scale = character.size / DESIGN_SIZE
  ctx.save()
  ctx.translate(character.x, character.y)
  ctx.scale(character.flip ? -scale : scale, scale)
  ctx.translate(-DESIGN_SIZE / 2, -DESIGN_SIZE / 2)
  ctx.strokeStyle = OUTLINE
  drawDesign()
  ctx.restore()
}

function drawFace(ctx: CanvasRenderingContext2D, eyeRadius: number, happy: boolean): void {
  ctx.fillStyle = OUTLINE
  for (const x of [32.5, 42.5]) {
    ctx.beginPath()
    ctx.arc(x, 17.5, eyeRadius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(37.5, 36.5, 8, radians(20), radians(160), !happy)
  ctx.stroke()
}

function drawSquare(ctx: CanvasRenderingContext2D, character: Character, color: string): void {
  drawCharacter(ctx, character, () => {
    drawBox(ctx, { x: 0, y: 0, width: DESIGN_SIZE, height: DESIGN_SIZE }, color)
    drawFace(ctx, 4, true)
  })
}

function drawBox(ctx: CanvasRenderingContext2D, { x, y, width, height }: Rect, color: string, outline = 1): void {
  ctx.fillStyle = color
  ctx.fillRect(x, y, width, height)
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = outline
  ctx.strokeRect(x + outline / 2, y + outline / 2, width - outline, height - outline)
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: Character, hurt = false): void {
  drawSquare(ctx, player, hurt ? HURT_COLOR : PLAYER_COLOR)
}

export function drawTarget(ctx: CanvasRenderingContext2D, target: Character): void {
  drawSquare(ctx, target, TARGET_COLOR)
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Character): void {
  drawCharacter(ctx, enemy, () => {
    ctx.fillStyle = ENEMY_COLOR
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(DESIGN_SIZE / 2, DESIGN_SIZE / 2, DESIGN_SIZE / 2 - 1, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    drawFace(ctx, 3.5, false)
  })
}

export function drawBlock(ctx: CanvasRenderingContext2D, block: Rect, outline = 1): void {
  drawBox(ctx, block, "#deb887", outline)
}

export function drawSpike(ctx: CanvasRenderingContext2D, { x, y, width, height }: Rect, up: boolean): void {
  const base = up ? y + height : y
  const tip = up ? y : y + height
  ctx.beginPath()
  ctx.moveTo(x + width / 2, tip)
  ctx.lineTo(x + width, base)
  ctx.lineTo(x, base)
  ctx.closePath()
  ctx.fillStyle = "#b0b0b0"
  ctx.fill()
  ctx.strokeStyle = OUTLINE
  ctx.lineWidth = 1
  ctx.stroke()
}
