import type { Vector2 } from "@/game/math"

const IMAGES = "/game-assets/images"
/** Edge length of one frame in every sprite sheet. */
export const FRAME_SIZE = 64

export type Direction = "down" | "left" | "right" | "up"

export type Animation = {
  sheet: string
  /** One row per direction, in this order. */
  rows: readonly Direction[]
  frames: number
  /** Frames per second. */
  rate: number
  loop?: boolean
}

const PLAYER_ROWS = ["down", "left", "right", "up"] as const
const SLIME_ROWS = ["down", "up", "left", "right"] as const

export const PLAYER = {
  idle: { sheet: "Swordsman_lvl1_Idle_full", rows: PLAYER_ROWS, frames: 12, rate: 12, loop: true },
  run: { sheet: "Swordsman_lvl1_Run_full", rows: PLAYER_ROWS, frames: 8, rate: 15, loop: true },
  attack: { sheet: "Swordsman_lvl1_attack_full", rows: PLAYER_ROWS, frames: 8, rate: 12 },
  hurt: { sheet: "Swordsman_lvl1_Hurt_full", rows: PLAYER_ROWS, frames: 5, rate: 12 },
  death: { sheet: "Swordsman_lvl1_Death_full", rows: PLAYER_ROWS, frames: 7, rate: 8 },
} satisfies Record<string, Animation>

/** The back view of the idle player has fewer frames than the other directions. */
const PLAYER_IDLE_UP: Animation = { ...PLAYER.idle, frames: 4, rate: 8 }

const slime = (type: number, attackFrames: number) =>
  ({
    idle: { sheet: `Slime${type}_Idle_full`, rows: SLIME_ROWS, frames: 6, rate: 8, loop: true },
    attack: { sheet: `slime${type}Attack`, rows: SLIME_ROWS, frames: attackFrames, rate: 12 },
    death: { sheet: `Slime${type}_Death_full`, rows: SLIME_ROWS, frames: 10, rate: 12 },
  }) satisfies Record<string, Animation>

export type SlimeType = 1 | 2 | 3
export const SLIMES = { 1: slime(1, 10), 2: slime(2, 11), 3: slime(3, 9) } satisfies Record<SlimeType, unknown>

export const HEARTS = ["hud_heartEmpty", "hud_heartHalf", "hud_heartFull"] as const

/** Loads every picture of the game right away; pictures that are not there yet are skipped when drawing. */
export class Pictures {
  private images = new Map<string, HTMLImageElement>()

  constructor(onLoad: () => void) {
    const animations = [PLAYER, ...Object.values(SLIMES)].flatMap((set): Animation[] => Object.values(set))
    for (const name of [...animations.map(({ sheet }) => sheet), ...HEARTS]) {
      const image = new Image()
      image.onload = onLoad
      image.src = `${IMAGES}/${name}.png`
      this.images.set(name, image)
    }
  }

  get(name: string): HTMLImageElement | null {
    const image = this.images.get(name)
    return image?.complete && image.naturalWidth > 0 ? image : null
  }
}

/** A character picture that plays one animation at a time; x/y is the center. */
export class Sprite implements Vector2 {
  x = 0
  y = 0
  direction: Direction = "down"
  private animation: Animation
  private time = 0

  constructor(animation: Animation) {
    this.animation = animation
  }

  /** True once a non-looping animation has shown its last frame; the picture stays there. */
  get finished(): boolean {
    const { loop, frames, rate } = this.current
    return !loop && this.time >= frames / rate
  }

  /** Starts an animation; a looping one that is already playing just continues. */
  play(animation: Animation): void {
    if (animation === this.animation && animation.loop) return
    this.animation = animation
    this.time = 0
  }

  update(deltaTime: number): void {
    this.time += deltaTime
  }

  draw(ctx: CanvasRenderingContext2D, pictures: Pictures, scale: number): void {
    const { sheet, rows, frames, rate, loop } = this.current
    const image = pictures.get(sheet)
    if (!image) return
    const frame = Math.floor(this.time * rate)
    const column = loop ? frame % frames : Math.min(frame, frames - 1)
    const size = FRAME_SIZE * scale
    ctx.drawImage(
      image,
      column * FRAME_SIZE, rows.indexOf(this.direction) * FRAME_SIZE, FRAME_SIZE, FRAME_SIZE,
      this.x - size / 2, this.y - size / 2, size, size
    )
  }

  private get current(): Animation {
    return this.animation === PLAYER.idle && this.direction === "up" ? PLAYER_IDLE_UP : this.animation
  }
}
