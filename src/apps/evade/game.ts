import { DragControl } from "@/game/drag-control"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import {
  circleHitsRect, distance, keepInside, moveBouncing, randomInt, randomRange, rectsOverlap, squareOf,
} from "@/game/math"
import { drawEnemy, drawPlayer, drawTarget, lookAt, type Character } from "@/game/shapes"
import { storageKey } from "@/lib/storage"

export type Scores = { score: number; highscore: number; alltime: number }

type GameEvents = {
  onScores: (scores: Scores) => void
  onGameOver: () => void
}

type Enemy = Character & { vx: number; vy: number }

const FIELD = { x: 0, y: 0, width: 600, height: 800 }
const BACKGROUND = "#008000"
const SIZE = 50
const SPAWN_MARGIN = 64
/** New enemies keep this distance to the player. */
const SAFE_DISTANCE = 100

const HIGHSCORE_KEY = storageKey("evade", "highscore")
const ALLTIME_KEY = storageKey("evade", "alltime")

const randomPlace = () => ({
  x: randomInt(SPAWN_MARGIN, FIELD.width - SPAWN_MARGIN),
  y: randomInt(SPAWN_MARGIN, FIELD.height - SPAWN_MARGIN),
})

/** Drag the player to the target; every target brings another enemy. */
export class Game {
  private field: Field
  private events: GameEvents
  private control: DragControl
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private player!: Character
  private target!: Character
  private enemies: Enemy[] = []
  private scores: Scores = {
    score: 0,
    highscore: Number(localStorage.getItem(HIGHSCORE_KEY)) || 0,
    alltime: Number(localStorage.getItem(ALLTIME_KEY)) || 0,
  }

  constructor(canvas: HTMLCanvasElement, events: GameEvents) {
    this.events = events
    this.field = new Field(canvas, FIELD, () => this.draw())
    this.control = new DragControl(this.field.surface)
    this.reset()
  }

  /** Starts a new run. */
  start(): void {
    this.reset()
    this.control.release()
    this.loop.start()
  }

  dispose(): void {
    this.loop.stop()
    this.control.dispose()
    this.field.dispose()
  }

  private reset(): void {
    this.player = { x: SIZE / 2, y: SIZE / 2, size: SIZE, flip: false }
    this.target = { ...randomPlace(), size: SIZE, flip: false }
    this.enemies = []
    this.spawnEnemy()
    this.scores = { ...this.scores, score: 0 }
    this.events.onScores(this.scores)
    this.draw()
  }

  private spawnEnemy(): void {
    let place = randomPlace()
    while (distance(place, this.player) < SAFE_DISTANCE) place = randomPlace()
    const angle = randomRange(0, Math.PI * 2)
    this.enemies.push({
      ...place,
      size: SIZE,
      flip: false,
      vx: Math.cos(angle) * randomRange(60, 180),
      vy: Math.sin(angle) * randomRange(60, 180),
    })
  }

  private update(deltaTime: number): void {
    const { player, target, enemies } = this
    const moved = this.control.takeMovement()
    player.x += moved.x
    player.y += moved.y
    keepInside(player, FIELD)
    if (Math.abs(moved.x) > 1) player.flip = moved.x < 0

    for (const enemy of enemies) {
      moveBouncing(enemy, FIELD, deltaTime)
      lookAt(enemy, player)
    }
    lookAt(target, player)

    const playerBox = squareOf(player)
    if (enemies.some((enemy) => circleHitsRect(enemy, playerBox))) {
      this.loop.stop()
      this.events.onGameOver()
    } else if (rectsOverlap(playerBox, squareOf(target))) {
      this.reachTarget()
    }
    this.draw()
  }

  private reachTarget(): void {
    const score = this.scores.score + 1
    const alltime = this.scores.alltime + 1
    const highscore = Math.max(score, this.scores.highscore)
    this.scores = { score, highscore, alltime }
    localStorage.setItem(HIGHSCORE_KEY, String(highscore))
    localStorage.setItem(ALLTIME_KEY, String(alltime))
    this.events.onScores(this.scores)
    this.target = { ...this.target, ...randomPlace() }
    this.spawnEnemy()
  }

  private draw(): void {
    // The field reports its first size before the game is set up.
    if (!this.player) return
    const { ctx } = this.field
    this.field.begin(BACKGROUND)
    drawTarget(ctx, this.target)
    for (const enemy of this.enemies) drawEnemy(ctx, enemy)
    drawPlayer(ctx, this.player)
  }
}
