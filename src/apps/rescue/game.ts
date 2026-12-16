import { centerOf, FIELD, gridOf, LEVELS, type Direction, type Level } from "@/apps/rescue/levels"
import { DragControl } from "@/game/drag-control"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import {
  circleHitsRect, keepInside, moveBouncing, rectsOverlap, squareOf, type Body, type Rect, type Vector2,
} from "@/game/math"
import { DESIGN_SIZE, drawBlock, drawEnemy, drawPlayer, drawTarget, lookAt, type Character } from "@/game/shapes"
import { Sound, type Voice } from "@/game/sound"

export type Progress = { level: number; deaths: number }

type GameEvents = {
  onProgress: (progress: Progress) => void
  onWin: () => void
}

type Enemy = Character & { vx: number; vy: number }

const SKY = "#87CEEB"
const GRASS = "#008000"
const PLAYER_SIZE = 50
/** Objects leave a thin gap to the edge of their cell. */
const CELL_FILL = 0.99
const ENEMY_SPEED = 250
/** Longest distance the player moves between two collision checks, so fast drags never skip a block. */
const MAX_STEP = PLAYER_SIZE / 4
/** Seconds the picture shakes before the level (re)starts. */
const RESTART_TIME = 0.1

const MUSIC = "/game-assets/audios/anomaly.mp3"
const MUSIC_VOLUME = 0.2

const DIRECTIONS: Record<Direction, { vx: number; vy: number }> = {
  left: { vx: -ENEMY_SPEED, vy: 0 },
  right: { vx: ENEMY_SPEED, vy: 0 },
  up: { vx: 0, vy: -ENEMY_SPEED },
  down: { vx: 0, vy: ENEMY_SPEED },
}

/** Moves a body, one axis after the other, and stops it at the bounds and at blocks. */
export function moveAgainstBlocks(body: Body, moved: Vector2, bounds: Rect, blocks: readonly Rect[]): void {
  const steps = Math.ceil(Math.max(Math.abs(moved.x), Math.abs(moved.y)) / MAX_STEP)
  const half = body.size / 2
  for (let i = 0; i < steps; i++) {
    body.x += moved.x / steps
    keepInside(body, bounds)
    for (const block of blocks) {
      if (rectsOverlap(squareOf(body), block)) body.x = moved.x > 0 ? block.x - half : block.x + block.width + half
    }
    body.y += moved.y / steps
    keepInside(body, bounds)
    for (const block of blocks) {
      if (rectsOverlap(squareOf(body), block)) body.y = moved.y > 0 ? block.y - half : block.y + block.height + half
    }
  }
}

/** Drag the player to all targets and back to the start without touching an enemy. */
export class Game {
  private field: Field
  private events: GameEvents
  private control: DragControl
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private sound = new Sound()
  private music: Voice | null = null
  private levelIndex = 0
  private deaths = 0
  private level!: Level
  private bounds!: Rect
  private player!: Character
  private blocks: Rect[] = []
  private targets: Character[] = []
  private enemies: Enemy[] = []
  private lastTarget = false
  /** Set after a hit or the last target: the picture shakes, then the next round starts. */
  private ending: { time: number; won: boolean } | null = null

  constructor(canvas: HTMLCanvasElement, events: GameEvents) {
    this.events = events
    this.field = new Field(canvas, FIELD, () => this.draw())
    this.control = new DragControl(this.field.surface)
    this.reset()
  }

  /** Starts a new game with level 1. */
  start(): void {
    this.reset()
    this.loop.start()
  }

  /** Stops the game and shows level 1 again. */
  reset(): void {
    this.loop.stop()
    this.deaths = 0
    this.levelIndex = 0
    this.startLevel()
    this.draw()
  }

  /** Call from a tap handler. The music continues where it was paused. */
  setMusic(on: boolean): void {
    this.sound.setPaused(!on)
    if (!on || this.music) return
    this.sound.unlock()
    this.music = this.sound.play(MUSIC, { volume: MUSIC_VOLUME, loop: true })
  }

  dispose(): void {
    this.loop.stop()
    this.control.dispose()
    this.sound.dispose()
    this.field.dispose()
  }

  private startLevel(): void {
    const level = LEVELS[this.levelIndex]
    if (!level) {
      this.loop.stop()
      this.events.onWin()
      return
    }
    const grid = gridOf(level)
    const size = grid.cell * CELL_FILL
    const place = (cell: number): Character => ({ ...centerOf(level, cell), size, flip: false })
    this.level = level
    this.bounds = grid
    this.player = { ...place(level.home), size: PLAYER_SIZE }
    this.targets = level.targets.map(place)
    this.blocks = level.blocks.map((cell) => squareOf(place(cell)))
    this.enemies = level.enemies.map(([cell, direction]) => ({ ...place(cell), ...DIRECTIONS[direction] }))
    this.lastTarget = false
    this.ending = null
    this.control.release()
    this.events.onProgress({ level: this.levelIndex + 1, deaths: this.deaths })
  }

  private update(deltaTime: number): void {
    if (this.ending) {
      this.ending.time -= deltaTime
      if (this.ending.time <= 0) {
        if (this.ending.won) this.levelIndex++
        this.startLevel()
      }
    } else {
      this.move(deltaTime)
    }
    this.draw(deltaTime)
  }

  private move(deltaTime: number): void {
    const { player, enemies, bounds, blocks } = this
    const moved = this.control.takeMovement()
    moveAgainstBlocks(player, moved, bounds, blocks)
    if (Math.abs(moved.x) > 1) player.flip = moved.x < 0

    for (const enemy of enemies) {
      const { x, y } = enemy
      moveBouncing(enemy, bounds, deltaTime)
      if (blocks.some((block) => circleHitsRect(enemy, block))) {
        Object.assign(enemy, { x, y, vx: -enemy.vx, vy: -enemy.vy })
      }
      lookAt(enemy, player)
    }
    for (const target of this.targets) lookAt(target, player)

    const playerBox = squareOf(player)
    if (enemies.some((enemy) => circleHitsRect(enemy, playerBox))) {
      this.deaths++
      this.events.onProgress({ level: this.levelIndex + 1, deaths: this.deaths })
      this.end(false)
      return
    }
    this.targets = this.targets.filter((target) => !rectsOverlap(playerBox, squareOf(target)))
    if (this.targets.length > 0) return
    if (this.lastTarget) {
      this.end(true)
    } else {
      this.lastTarget = true
      const size = gridOf(this.level).cell * CELL_FILL
      this.targets = [{ ...centerOf(this.level, this.level.home), size, flip: false }]
    }
  }

  private end(won: boolean): void {
    this.ending = { time: RESTART_TIME, won }
    this.field.shake(RESTART_TIME, 0.05)
  }

  private draw(deltaTime = 0): void {
    // The field reports its first size before the game is set up.
    if (!this.player) return
    const { ctx } = this.field
    this.field.begin(SKY, deltaTime)
    ctx.fillStyle = GRASS
    ctx.fillRect(this.bounds.x, this.bounds.y, this.bounds.width, this.bounds.height)
    for (const block of this.blocks) drawBlock(ctx, block, block.width / DESIGN_SIZE)
    for (const target of this.targets) drawTarget(ctx, target)
    for (const enemy of this.enemies) drawEnemy(ctx, enemy)
    drawPlayer(ctx, this.player, this.ending?.won === false)
  }
}
