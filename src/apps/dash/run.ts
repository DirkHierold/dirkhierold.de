import levels from "@/apps/dash/level.json"
import { rectsOverlap, type Rect } from "@/game/math"

export const FIELD = { width: 800, height: 600 }
export const PLAYER_SIZE = 50
/** The player stays here; the level scrolls towards it. */
const PLAYER_X = 100
const SCROLL_SPEED = 350
const GRAVITY = 2000
const JUMP_SPEED = 583
/** How far (pixels) the player may already be below a block's top and still land on it. */
const LANDING_TOLERANCE = 4
/** Longest simulated step in seconds, so nothing is skipped at low frame rates. */
const MAX_STEP = 1 / 60

export type Obstacle = Rect & { type: "platform" | "spike-up" | "spike-down" }
export type Outcome = "running" | "crashed" | "finished"

const isObstacle = (element: Rect & { type: string }): element is Obstacle => element.type !== "goal"

/** All elements with their position in the world; in the file, xWorld is the distance to the previous element. */
function buildCourse(): { obstacles: Obstacle[]; goalX: number } {
  let x = 0
  const elements = levels.flat().map(({ xWorld, type, y, width, height }) => {
    x += xWorld
    return { x: FIELD.width + x, y, width, height, type }
  })
  return { obstacles: elements.filter(isObstacle), goalX: elements.find(({ type }) => type === "goal")?.x ?? Infinity }
}

const { obstacles, goalX } = buildCourse()

/** Only the middle of a spike is deadly. */
const spikeHitbox = ({ x, y, width, height }: Rect): Rect => ({
  x: x + width / 3,
  y: y + height / 4,
  width: width * 0.25,
  height: height * 0.75,
})

/** One attempt: the simulation of the running player, without drawing or input. */
export class Run {
  /** Distance the level has scrolled. */
  scrolled = 0
  /** Top edge of the player. */
  y = FIELD.height - PLAYER_SIZE
  outcome: Outcome = "running"
  private speedY = 0
  private onFloor = true

  /** The player in screen coordinates. */
  get player(): Rect {
    return { x: PLAYER_X, y: this.y, width: PLAYER_SIZE, height: PLAYER_SIZE }
  }

  /** Obstacles on the screen, in screen coordinates. */
  get visible(): Obstacle[] {
    return obstacles
      .map((obstacle) => ({ ...obstacle, x: obstacle.x - this.scrolled }))
      .filter(({ x, width }) => x < FIELD.width && x + width > 0)
  }

  jump(): void {
    if (!this.onFloor) return
    this.speedY = -JUMP_SPEED
    this.onFloor = false
  }

  update(deltaTime: number): Outcome {
    const steps = Math.ceil(deltaTime / MAX_STEP)
    for (let i = 0; i < steps && this.outcome === "running"; i++) this.step(deltaTime / steps)
    return this.outcome
  }

  private step(deltaTime: number): void {
    const previousBottom = this.y + PLAYER_SIZE
    this.scrolled += SCROLL_SPEED * deltaTime
    // Exact for constant acceleration: the jump is the same at every frame rate.
    this.y += this.speedY * deltaTime + (GRAVITY * deltaTime ** 2) / 2
    this.speedY += GRAVITY * deltaTime
    this.onFloor = false
    if (this.y >= FIELD.height - PLAYER_SIZE) this.land(FIELD.height)

    for (const obstacle of this.visible) {
      const hitbox = obstacle.type === "platform" ? obstacle : spikeHitbox(obstacle)
      if (!rectsOverlap(this.player, hitbox)) continue
      const fromAbove = this.speedY >= 0 && previousBottom <= obstacle.y + LANDING_TOLERANCE
      if (obstacle.type === "platform" && fromAbove) {
        this.land(obstacle.y)
      } else {
        this.outcome = "crashed"
        return
      }
    }
    // The goal counts as soon as it comes into view.
    if (goalX - this.scrolled <= FIELD.width) this.outcome = "finished"
  }

  private land(floor: number): void {
    this.y = floor - PLAYER_SIZE
    this.speedY = 0
    this.onFloor = true
  }
}
