import level from "@/apps/left-or-right/level.json"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import type { Rect, Vector2 } from "@/game/math"
import { Particles } from "@/game/particles"
import { drawBlock, drawPlayer, drawTarget, type Character } from "@/game/shapes"

type Side = "left" | "right"

type GameEvents = {
  onAttempt: (attempt: number) => void
  onWin: () => void
}

const FIELD = { width: 600, height: 800 }
const BACKGROUND = "#87CEEB"
const SIZE = 50
const START_PLATFORM: Rect = { x: 200, y: 750, width: 200, height: 50 }
const PLATFORM_X: Record<Side, number> = { left: 50, right: 400 }
const GOAL_X = 200

/** Seconds of a jump and of a platform breaking away. */
const JUMP_TIME = 0.3
const BREAK_TIME = 0.3
const BREAK_DROP = 40
/** Seconds between the explosion and the next attempt. */
const RESTART_TIME = 0.7

const pairs = level.filter(({ type }) => type === "platform-pair")
const goal = level.find(({ type }) => type === "goal")

const standingOn = (platform: Rect, offset: number): Vector2 => ({
  x: platform.x + offset + SIZE / 2,
  y: platform.y - SIZE / 2,
})

/** Jump from platform pair to platform pair; one side of each pair breaks. The way stays the same until it is found. */
export class Game {
  private field: Field
  private events: GameEvents
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private particles = new Particles()
  private attempt = 0
  /** The side that breaks, for each pair. */
  private breaking: Side[] = pairs.map(({ breakLeft }) => (breakLeft ? "left" : "right"))
  private player: Character = { x: 0, y: 0, size: SIZE, flip: false }
  private platforms: Rect[] = []
  private pair: Record<Side, Rect> | null = null
  private pairIndex = 0
  private jump: { from: Vector2; to: Vector2; time: number; safe: boolean; broken: Rect } | null = null
  private broken: { platform: Rect; time: number } | null = null
  /** Seconds until the next attempt; null while the player is alive. */
  private restartTime: number | null = null

  constructor(canvas: HTMLCanvasElement, events: GameEvents) {
    this.events = events
    this.field = new Field(canvas, FIELD, () => this.draw())
    this.reset()
    this.draw()
  }

  /** Starts a new game with attempt 1. */
  start(): void {
    this.attempt = 0
    this.nextAttempt()
    this.field.surface.addEventListener("pointerdown", this.onPointerDown)
    window.addEventListener("keydown", this.onKeyDown)
    this.loop.start()
  }

  dispose(): void {
    this.stop()
    this.field.dispose()
  }

  private stop(): void {
    this.loop.stop()
    this.field.surface.removeEventListener("pointerdown", this.onPointerDown)
    window.removeEventListener("keydown", this.onKeyDown)
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.choose(event.clientX < window.innerWidth / 2 ? "left" : "right")
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "ArrowLeft") this.choose("left")
    if (event.key === "ArrowRight") this.choose("right")
  }

  private nextAttempt(): void {
    this.attempt++
    this.events.onAttempt(this.attempt)
    this.reset()
  }

  private reset(): void {
    Object.assign(this.player, standingOn(START_PLATFORM, 75))
    this.platforms = [START_PLATFORM]
    this.particles.clear()
    this.jump = null
    this.broken = null
    this.restartTime = null
    this.pairIndex = 0
    this.showPair()
  }

  private showPair(): void {
    const next = pairs[this.pairIndex]
    if (!next) {
      this.pair = null
      return
    }
    const { y, width, height } = next
    this.pair = {
      left: { x: PLATFORM_X.left, y, width, height },
      right: { x: PLATFORM_X.right, y, width, height },
    }
    this.platforms.push(this.pair.left, this.pair.right)
  }

  private choose(side: Side): void {
    if (!this.pair || this.jump || this.restartTime !== null) return
    const breakingSide = this.breaking[this.pairIndex] ?? "left"
    const safe = side !== breakingSide
    const broken = this.pair[breakingSide]
    const { x, y } = this.player
    this.jump = { from: { x, y }, to: standingOn(this.pair[side], 50), time: 0, safe, broken }
    if (safe) this.breakAway(broken)
  }

  private breakAway(platform: Rect): void {
    this.platforms = this.platforms.filter((other) => other !== platform)
    this.broken = { platform, time: 0 }
  }

  private update(deltaTime: number): void {
    this.particles.update(deltaTime)
    if (this.broken) {
      this.broken.time += deltaTime
      if (this.broken.time >= BREAK_TIME) this.broken = null
    }
    if (this.restartTime !== null) {
      this.restartTime -= deltaTime
      if (this.restartTime <= 0) this.nextAttempt()
    } else {
      this.particles.trail({ x: this.player.x - SIZE / 2 - 10, y: this.player.y }, deltaTime)
      this.updateJump(deltaTime)
    }
    this.draw(deltaTime)
  }

  private updateJump(deltaTime: number): void {
    const { jump } = this
    if (!jump) return
    jump.time += deltaTime
    const rest = 1 - Math.min(jump.time / JUMP_TIME, 1)
    const eased = 1 - rest ** 3
    this.player.x = jump.from.x + (jump.to.x - jump.from.x) * eased
    this.player.y = jump.from.y + (jump.to.y - jump.from.y) * eased
    if (rest > 0) return

    this.jump = null
    if (!jump.safe) {
      this.breakAway(jump.broken)
      this.field.shake(0.2, 0.01)
      this.particles.explode(this.player)
      this.restartTime = RESTART_TIME
      return
    }
    this.pairIndex++
    this.showPair()
    if (!this.pair) this.win()
  }

  private win(): void {
    this.stop()
    this.events.onWin()
    // The next game has a new way to find.
    this.breaking = pairs.map(() => (Math.random() < 0.5 ? "left" : "right"))
  }

  private draw(deltaTime = 0): void {
    const { ctx } = this.field
    this.field.begin(BACKGROUND, deltaTime)
    for (const platform of this.platforms) drawBlock(ctx, platform)
    if (this.broken) {
      const { platform, time } = this.broken
      const progress = Math.min(time / BREAK_TIME, 1)
      ctx.globalAlpha = 1 - progress
      drawBlock(ctx, { ...platform, y: platform.y + BREAK_DROP * progress })
      ctx.globalAlpha = 1
    }
    if (!this.pair && goal) {
      const platform = { x: GOAL_X, y: goal.y, width: goal.width, height: goal.height }
      drawBlock(ctx, platform)
      drawTarget(ctx, { ...standingOn(platform, 75), size: SIZE, flip: false })
    }
    this.particles.draw(ctx)
    if (this.restartTime === null) drawPlayer(ctx, this.player)
  }
}
