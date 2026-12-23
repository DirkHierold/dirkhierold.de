import { FIELD, JUMP_TIME, PLAYER_SIZE, Run } from "@/apps/dash/run"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import { Particles } from "@/game/particles"
import { drawBlock, drawPlayer, drawSpike } from "@/game/shapes"

type GameEvents = {
  onAttempt: (attempt: number) => void
  /** Whole percent of the course, reported when it changes. */
  onProgress: (percent: number) => void
  onWin: () => void
}

/** Seconds between the explosion and the next attempt. */
const RESTART_TIME = 0.7
const QUARTER_TURN = Math.PI / 2
/** In the air the player turns forwards: half a turn per jump on flat ground. */
const SPIN_SPEED = Math.PI / JUMP_TIME
/** How fast the player settles on the nearest side after landing (per second). */
const SETTLE_RATE = 18
/** Squash on landing, stretch on take-off: strength, decay (per second) and wobble (radians per second). */
const BOUNCE = { strength: 0.3, decay: 7, wobble: 24 }

/** Jump over spikes and onto blocks while the level scrolls by; a crash starts the next attempt. */
export class Game {
  private field: Field
  private events: GameEvents
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private particles = new Particles()
  private run = new Run()
  private attempt = 0
  private restartTime = 0
  private percent = 0
  /** Turn of the player in radians. */
  private spin = 0
  private wasGrounded = true
  /** Seconds since the last take-off or landing, and +1 for a squash, -1 for a stretch. */
  private bounceTime = Infinity
  private bounceSign = 1

  constructor(canvas: HTMLCanvasElement, events: GameEvents) {
    this.events = events
    this.field = new Field(canvas, FIELD, () => this.draw())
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

  private onPointerDown = (): void => this.run.jump()

  private onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === " " || event.key === "Enter") this.run.jump()
  }

  private nextAttempt(): void {
    this.attempt++
    this.events.onAttempt(this.attempt)
    this.run = new Run()
    this.particles.clear()
    this.reportProgress()
    this.spin = 0
    this.wasGrounded = true
    this.bounceTime = Infinity
  }

  private update(deltaTime: number): void {
    const { run, particles } = this
    particles.update(deltaTime)
    if (run.outcome === "crashed") {
      this.restartTime -= deltaTime
      if (this.restartTime <= 0) this.nextAttempt()
    } else {
      const outcome = run.update(deltaTime)
      this.animate(deltaTime)
      this.reportProgress()
      const { x, y } = run.player
      particles.trail({ x: x - 10, y: y + PLAYER_SIZE / 2 }, deltaTime)
      if (outcome === "crashed") {
        particles.explode({ x: x + PLAYER_SIZE / 2, y: y + PLAYER_SIZE / 2 })
        this.restartTime = RESTART_TIME
      } else if (outcome === "finished") {
        this.stop()
        this.events.onWin()
      }
    }
    this.draw()
  }

  private reportProgress(): void {
    const percent = Math.floor(this.run.progress * 100)
    if (percent === this.percent && this.run.scrolled > 0) return
    this.percent = percent
    this.events.onProgress(percent)
  }

  /** Spins the player in the air and lets it bounce on take-off and landing. */
  private animate(deltaTime: number): void {
    const { grounded } = this.run
    if (grounded !== this.wasGrounded) {
      this.bounceTime = 0
      this.bounceSign = grounded ? 1 : -1
      this.wasGrounded = grounded
    }
    this.bounceTime += deltaTime
    if (grounded) {
      const side = Math.round(this.spin / QUARTER_TURN) * QUARTER_TURN
      this.spin += (side - this.spin) * Math.min(1, SETTLE_RATE * deltaTime)
    } else {
      this.spin += SPIN_SPEED * deltaTime
    }
  }

  private draw(): void {
    const { ctx } = this.field
    const { run } = this
    this.field.begin()
    ctx.save()
    ctx.translate(-run.scrolled, 0)
    for (const obstacle of run.visible) {
      if (obstacle.type === "platform") drawBlock(ctx, obstacle)
      else drawSpike(ctx, obstacle, obstacle.type === "spike-up")
    }
    ctx.restore()
    this.particles.draw(ctx)
    if (run.outcome !== "crashed") this.drawPlayer()
  }

  /** Squashed or stretched from its bottom edge, turned around its centre. */
  private drawPlayer(): void {
    const { ctx } = this.field
    const { x, y } = this.run.player
    const { strength, decay, wobble } = BOUNCE
    const t = this.bounceTime
    const squash = this.bounceSign * strength * Math.exp(-decay * t) * Math.cos(wobble * t)
    ctx.save()
    ctx.translate(x + PLAYER_SIZE / 2, y + PLAYER_SIZE)
    ctx.scale(1 + squash, 1 - squash)
    ctx.translate(0, -PLAYER_SIZE / 2)
    ctx.rotate(this.spin)
    drawPlayer(ctx, { x: 0, y: 0, size: PLAYER_SIZE, flip: false })
    ctx.restore()
  }
}
