import { SECTIONS } from "@/apps/dash/level"
import { rectsOverlap, type Rect } from "@/game/math"

export const FIELD = { width: 800, height: 600 }
export const PLAYER_SIZE = 50
/** Edge of one cell of the course (see level.ts). */
export const CELL = 50
/** The player stays here; the level scrolls towards it. */
const PLAYER_X = 100
const SCROLL_SPEED = 350
const GRAVITY = 2000
const JUMP_SPEED = 583
/** Seconds from a jump on flat ground to the landing. */
export const JUMP_TIME = (2 * JUMP_SPEED) / GRAVITY
/** How far (pixels) the player may already be below a block's top and still land on it. */
const LANDING_TOLERANCE = 4
/** Longest simulated step in seconds, so nothing is skipped at low frame rates. */
const MAX_STEP = 1 / 60

export type Obstacle = Rect & { type: "platform" | "spike-up" | "spike-down" }
export type Outcome = "running" | "crashed" | "finished"
export type Course = { obstacles: Obstacle[]; goalX: number }

const CELLS: Record<string, { type: Obstacle["type"]; height: number }> = {
  "#": { type: "platform", height: CELL },
  "=": { type: "platform", height: CELL / 2 },
  "^": { type: "spike-up", height: CELL },
  v: { type: "spike-down", height: CELL },
}

/**
 * Turns the drawn sections into obstacles in world coordinates, sorted by x.
 * The course starts one screen to the right; the goal follows one screen after the last section.
 */
export function buildCourse(sections: readonly (readonly string[])[]): Course {
  const obstacles: Obstacle[] = []
  let left = FIELD.width
  for (const rows of sections) {
    const width = Math.max(...rows.map((row) => row.length))
    for (let column = 0; column < width; column++) {
      rows.forEach((row, index) => {
        const cell = CELLS[row[column] ?? " "]
        if (!cell) return
        const y = FIELD.height - (rows.length - index) * CELL
        obstacles.push({ x: left + column * CELL, y, width: CELL, height: cell.height, type: cell.type })
      })
    }
    left += width * CELL
  }
  return { obstacles, goalX: left + FIELD.width }
}

const COURSE = buildCourse(SECTIONS)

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
  private course: Course
  private speedY = 0
  private onFloor = true
  /** Index of the first obstacle that may still be on the screen. */
  private first = 0

  /** The player in screen coordinates. */
  get player(): Rect {
    return { x: PLAYER_X, y: this.y, width: PLAYER_SIZE, height: PLAYER_SIZE }
  }

  /** The player in world coordinates, like the obstacles. */
  get playerInWorld(): Rect {
    return { x: PLAYER_X + this.scrolled, y: this.y, width: PLAYER_SIZE, height: PLAYER_SIZE }
  }

  /** Share of the course behind the player, from 0 to 1 (1 when the goal comes into view). */
  get progress(): number {
    return Math.min(1, this.scrolled / (this.course.goalX - FIELD.width))
  }

  /** True while the player stands on the floor or a block. */
  get grounded(): boolean {
    return this.onFloor
  }

  /** Obstacles on the screen, in world coordinates (all cells are equally wide, so they stay sorted). */
  get visible(): Obstacle[] {
    const { obstacles } = this.course
    while (this.first < obstacles.length && (obstacles[this.first]?.x ?? 0) + CELL <= this.scrolled) this.first++
    let end = this.first
    while (end < obstacles.length && (obstacles[end]?.x ?? 0) < this.scrolled + FIELD.width) end++
    return obstacles.slice(this.first, end)
  }

  constructor(course: Course = COURSE) {
    this.course = course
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
      // Read anew for every obstacle: landing on one moves the player.
      if (!rectsOverlap(this.playerInWorld, hitbox)) continue
      const fromAbove = this.speedY >= 0 && previousBottom <= obstacle.y + LANDING_TOLERANCE
      if (obstacle.type === "platform" && fromAbove) {
        this.land(obstacle.y)
      } else {
        this.outcome = "crashed"
        return
      }
    }
    // The goal counts as soon as it comes into view.
    if (this.course.goalX - this.scrolled <= FIELD.width) this.outcome = "finished"
  }

  private land(floor: number): void {
    this.y = floor - PLAYER_SIZE
    this.speedY = 0
    this.onFloor = true
  }
}
