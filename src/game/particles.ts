import { randomRange, type Vector2 } from "@/game/math"
import { gamePalette } from "@/game/palette"

function defaultColors(): string[] {
  const { player, target, enemy } = gamePalette()
  return [player, target, enemy]
}

type Particle = Vector2 & { vx: number; vy: number; age: number; life: number; size: number; color: string }

/** Seconds between two particles of a trail. */
const TRAIL_INTERVAL = 0.04

/** Small squares that fly, shrink and fade: the trail behind a character and explosions. */
export class Particles {
  private particles: Particle[] = []
  private trailTime = 0

  /** Call every frame while the trail is on: particles drift to the left of the position. */
  trail({ x, y }: Vector2, deltaTime: number, speed = 60): void {
    this.trailTime += deltaTime
    while (this.trailTime >= TRAIL_INTERVAL) {
      this.trailTime -= TRAIL_INTERVAL
      const vx = -speed * randomRange(0.7, 1.3)
      const color = gamePalette().trail
      this.particles.push({ x, y, vx, vy: randomRange(-0.3, 0.3) * speed, age: 0, life: 0.4, size: 9, color })
    }
  }

  /** A burst of squares, by default in the characters' colours. */
  explode({ x, y }: Vector2, colors: readonly string[] = defaultColors(), count = 60): void {
    const player = colors[0] ?? gamePalette().player
    for (let i = 0; i < count; i++) {
      const angle = randomRange(0, Math.PI * 2)
      const speed = randomRange(30, 200)
      const color = colors[i % colors.length] ?? player
      this.particles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 0.6, size: 16, color,
      })
    }
  }

  clear(): void {
    this.particles = []
  }

  update(deltaTime: number): void {
    for (const particle of this.particles) {
      particle.age += deltaTime
      particle.x += particle.vx * deltaTime
      particle.y += particle.vy * deltaTime
    }
    this.particles = this.particles.filter(({ age, life }) => age < life)
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.save()
    for (const { x, y, age, life, size, color } of this.particles) {
      const rest = 1 - age / life
      ctx.globalAlpha = rest
      ctx.fillStyle = color
      ctx.fillRect(x - (size * rest) / 2, y - (size * rest) / 2, size * rest, size * rest)
    }
    ctx.restore()
  }
}
