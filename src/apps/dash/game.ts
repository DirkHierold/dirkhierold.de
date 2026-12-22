import { FIELD, PLAYER_SIZE, Run } from "@/apps/dash/run"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import { Particles } from "@/game/particles"
import { drawBlock, drawPlayer, drawSpike } from "@/game/shapes"

type GameEvents = {
  onAttempt: (attempt: number) => void
  onWin: () => void
}

/** Seconds between the explosion and the next attempt. */
const RESTART_TIME = 0.7

/** Jump over spikes and onto blocks while the level scrolls by; a crash starts the next attempt. */
export class Game {
  private field: Field
  private events: GameEvents
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private particles = new Particles()
  private run = new Run()
  private attempt = 0
  private restartTime = 0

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
  }

  private update(deltaTime: number): void {
    const { run, particles } = this
    particles.update(deltaTime)
    if (run.outcome === "crashed") {
      this.restartTime -= deltaTime
      if (this.restartTime <= 0) this.nextAttempt()
    } else {
      const outcome = run.update(deltaTime)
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

  private draw(): void {
    const { ctx } = this.field
    this.field.begin()
    for (const obstacle of this.run.visible) {
      if (obstacle.type === "platform") drawBlock(ctx, obstacle)
      else drawSpike(ctx, obstacle, obstacle.type === "spike-up")
    }
    this.particles.draw(ctx)
    if (this.run.outcome === "crashed") return
    const { x, y } = this.run.player
    drawPlayer(ctx, { x: x + PLAYER_SIZE / 2, y: y + PLAYER_SIZE / 2, size: PLAYER_SIZE, flip: false })
  }
}
