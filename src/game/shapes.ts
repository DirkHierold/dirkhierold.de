import type { Body, Rect } from "@/game/math"
import { gamePalette } from "@/game/palette"

/** A square or round character that looks to the right, or to the left when flipped. */
export type Character = Body & { flip: boolean }

/** Characters are designed at this size and scaled from there. */
export const DESIGN_SIZE = 50
/** The ring that tells the target apart from the player of the same colour. */
const TARGET_RING = 3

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
  drawDesign()
  ctx.restore()
}

function drawFace(ctx: CanvasRenderingContext2D, eyeRadius: number, happy: boolean): void {
  const { face } = gamePalette()
  ctx.fillStyle = face
  ctx.strokeStyle = face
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

// No outlines: a dark stroke would vanish in the dark theme (as in Balancly).
function drawSquare(ctx: CanvasRenderingContext2D, character: Character, color: string, ring?: string): void {
  drawCharacter(ctx, character, () => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, DESIGN_SIZE, DESIGN_SIZE)
    if (ring) {
      ctx.strokeStyle = ring
      ctx.lineWidth = TARGET_RING
      ctx.strokeRect(TARGET_RING / 2, TARGET_RING / 2, DESIGN_SIZE - TARGET_RING, DESIGN_SIZE - TARGET_RING)
    }
    drawFace(ctx, 4, true)
  })
}

export function drawPlayer(ctx: CanvasRenderingContext2D, player: Character, hurt = false): void {
  const palette = gamePalette()
  drawSquare(ctx, player, hurt ? palette.hurt : palette.player)
}

export function drawTarget(ctx: CanvasRenderingContext2D, target: Character): void {
  const palette = gamePalette()
  drawSquare(ctx, target, palette.target, palette.foreground)
}

export function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Character): void {
  drawCharacter(ctx, enemy, () => {
    ctx.fillStyle = gamePalette().enemy
    ctx.beginPath()
    ctx.arc(DESIGN_SIZE / 2, DESIGN_SIZE / 2, DESIGN_SIZE / 2, 0, Math.PI * 2)
    ctx.fill()
    drawFace(ctx, 3.5, false)
  })
}

export function drawBlock(ctx: CanvasRenderingContext2D, { x, y, width, height }: Rect): void {
  ctx.fillStyle = gamePalette().block
  ctx.fillRect(x, y, width, height)
}

export function drawSpike(ctx: CanvasRenderingContext2D, { x, y, width, height }: Rect, up: boolean): void {
  const base = up ? y + height : y
  const tip = up ? y : y + height
  ctx.beginPath()
  ctx.moveTo(x + width / 2, tip)
  ctx.lineTo(x + width, base)
  ctx.lineTo(x, base)
  ctx.closePath()
  ctx.fillStyle = gamePalette().hazard
  ctx.fill()
}
