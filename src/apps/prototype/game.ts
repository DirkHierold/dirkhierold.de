import {
  FRAME_SIZE, HEARTS, Pictures, PLAYER, SLIMES, Sprite, type Direction, type SlimeType,
} from "@/apps/prototype/sprites"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import { circleHitsRect, clamp, distance, randomInt, type Body, type Vector2 } from "@/game/math"
import { gamePalette } from "@/game/palette"
import { Particles } from "@/game/particles"
import { Sound, type Voice } from "@/game/sound"

type PlayerState = "idle" | "run" | "attack" | "hurt" | "death"
type SlimeState = "idle" | "attack" | "death"
type Slime = { type: SlimeType; state: SlimeState; sprite: Sprite; attackTimer: number }

type GameEvents = { onGameOver: () => void }

const PLAYER_SCALE = 3
const SLIME_SCALE = 2
/** Pixels per second. */
const RUN_SPEED = 480
const MAX_HEALTH = 3
/** Seconds between two attacks of a slime. */
const SLIME_ATTACK_INTERVAL = 3
/** New slimes appear this far from the edge. */
const SPAWN_MARGIN = 100
/** Where the player stops in front of a slime, relative to the attack range. */
const APPROACH = 1.1
/** Seconds a lost heart shows each of its pictures: full, half, empty. */
const HEART_FRAME_TIME = 0.2
/** Seconds a tap stays visible. */
const TAP_TIME = 0.4

const AUDIO = "/game-assets/audios"
const SOUNDS = {
  music: `${AUDIO}/Magic Elderwood Forest - Overworld.mp3`,
  swings: [`${AUDIO}/swing.wav`, `${AUDIO}/swing2.wav`, `${AUDIO}/swing3.wav`],
  blood: `${AUDIO}/blood.wav`,
  footstep: `${AUDIO}/footstep.ogg`,
  lose: `${AUDIO}/Lose vol. 1.wav`,
} as const

const VECTORS: Record<Direction, Vector2> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}
const DIRECTIONS: readonly Direction[] = ["down", "up", "left", "right"]

function directionTo(from: Vector2, to: Vector2): Direction {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? "right" : "left"
  return dy > 0 ? "down" : "up"
}

const circlesOverlap = (a: Body, b: Body) => distance(a, b) < (a.size + b.size) / 2
const circle = (center: Vector2, radius: number): Body => ({ x: center.x, y: center.y, size: radius * 2 })

/** Tap the ground to run and a slime to attack it. */
export class Game {
  private field: Field
  private events: GameEvents
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private pictures = new Pictures(() => this.draw())
  private particles = new Particles()
  private sound = new Sound()
  private music: Voice | null = null
  private footsteps: Voice | null = null
  /** A finger reaches a little less far than a mouse. */
  private reach = window.matchMedia("(pointer: coarse)").matches ? 50 : 60
  private size = { width: 0, height: 0 }

  private player = new Sprite(PLAYER.idle)
  private state: PlayerState = "idle"
  private health = MAX_HEALTH
  /** Seconds since the last heart was lost. */
  private heartTime = Infinity
  private destination: { position: Vector2; attack: boolean } | null = null
  private slime!: Slime
  private taps: { position: Vector2; attack: boolean; time: number }[] = []

  constructor(canvas: HTMLCanvasElement, events: GameEvents) {
    this.events = events
    this.field = new Field(canvas, "fill", () => this.onResize())
    this.reset()
    this.draw()
  }

  /** Starts a new run. Call from a tap handler: it unlocks audio on iOS. */
  start(): void {
    this.reset()
    this.sound.unlock([...SOUNDS.swings, SOUNDS.blood, SOUNDS.footstep, SOUNDS.lose])
    this.music?.stop()
    this.music = this.sound.play(SOUNDS.music, { volume: 0.5, loop: true })
    this.field.surface.addEventListener("pointerdown", this.onPointerDown)
    this.loop.start()
  }

  /** Mutes or unmutes music and effects; the music continues where it was muted. */
  setSoundOn(on: boolean): void {
    this.sound.setPaused(!on)
  }

  dispose(): void {
    this.stop()
    this.sound.dispose()
    this.field.dispose()
  }

  private stop(): void {
    this.loop.stop()
    this.field.surface.removeEventListener("pointerdown", this.onPointerDown)
  }

  /** Characters and distances are designed for 800 x 600 and shrink or grow with the screen. */
  private get scale(): number {
    return Math.min(this.field.width / 800, this.field.height / 600)
  }

  private get playerBody(): Body {
    return circle({ x: this.player.x, y: this.player.y + 24 * this.scale }, 24 * this.scale)
  }

  private get slimeBody(): Body {
    const { x, y } = this.slime.sprite
    return circle({ x: x + 2 * this.scale, y: y + 2 * this.scale }, 14 * this.scale)
  }

  private reset(): void {
    this.size = { width: this.field.width, height: this.field.height }
    this.player = new Sprite(PLAYER.idle)
    this.player.x = this.field.width / 2
    this.player.y = this.field.height / 2
    this.state = "idle"
    this.health = MAX_HEALTH
    this.heartTime = Infinity
    this.destination = null
    this.taps = []
    this.particles.clear()
    this.spawnSlime()
  }

  private spawnSlime(): void {
    const { width, height } = this.field
    const type = ([1, 2, 3] as const)[randomInt(0, 3)] ?? 1
    const sprite = new Sprite(SLIMES[type].idle)
    sprite.direction = DIRECTIONS[randomInt(0, DIRECTIONS.length)] ?? "down"
    // Try to keep some distance to the player; on tiny screens any place must do.
    for (let attempt = 0; attempt < 20; attempt++) {
      sprite.x = randomInt(SPAWN_MARGIN, width - SPAWN_MARGIN)
      sprite.y = randomInt(SPAWN_MARGIN, height - SPAWN_MARGIN)
      if (distance(sprite, this.player) > 150 * this.scale) break
    }
    this.slime = { type, state: "idle", sprite, attackTimer: 0 }
  }

  /** Keeps everything at the same relative place, e.g. when the phone is turned. */
  private onResize(): void {
    const { width, height } = this.field
    const scaleX = width / this.size.width
    const scaleY = height / this.size.height
    for (const point of [this.player, this.slime.sprite, ...(this.destination ? [this.destination.position] : [])]) {
      point.x *= scaleX
      point.y *= scaleY
    }
    this.size = { width, height }
    this.draw()
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (this.state === "death") return
    const position = this.field.toField(event)
    const { sprite, state } = this.slime
    const reachable = (FRAME_SIZE * SLIME_SCALE * this.scale * 1.3) / 2
    const onSlime =
      state !== "death" &&
      Math.abs(position.x - sprite.x) <= reachable &&
      Math.abs(position.y - sprite.y) <= reachable
    if (onSlime) this.approachSlime()
    else this.destination = { position: this.insideField(position), attack: false }
    this.taps.push({ position: onSlime ? { x: sprite.x, y: sprite.y } : position, attack: onSlime, time: 0 })
    if ("vibrate" in navigator) navigator.vibrate(onSlime ? [15, 50, 15] : 10)
  }

  private approachSlime(): void {
    const range = this.reach * this.scale
    if (distance(this.player, this.slime.sprite) <= range) {
      this.destination = null
      this.attack()
      return
    }
    const from = this.playerBody
    const to = this.slimeBody
    const gap = distance(from, to)
    // Already close enough between body and sprite center: attack from here.
    const way = gap > 0 ? Math.max(0, 1 - (range * APPROACH) / gap) : 0
    const position = { x: this.player.x + (to.x - from.x) * way, y: this.player.y + (to.y - from.y) * way }
    this.destination = { position: this.insideField(position), attack: true }
  }

  /** The nearest position where the player's body is completely on the field. */
  private insideField({ x, y }: Vector2): Vector2 {
    const radius = 24 * this.scale
    return { x: clamp(x, radius, this.field.width - radius), y: clamp(y, 0, this.field.height - 2 * radius) }
  }

  private update(deltaTime: number): void {
    this.heartTime += deltaTime
    this.player.update(deltaTime)
    this.slime.sprite.update(deltaTime)
    this.particles.update(deltaTime)
    for (const tap of this.taps) tap.time += deltaTime
    this.taps = this.taps.filter(({ time }) => time < TAP_TIME)

    if (this.state === "death") {
      if (this.player.finished) {
        this.stop()
        this.events.onGameOver()
      }
    } else {
      this.updatePlayer(deltaTime)
      this.updateSlime(deltaTime)
      this.checkHits()
    }
    this.updateFootsteps()
    this.draw(deltaTime)
  }

  private updatePlayer(deltaTime: number): void {
    const { player } = this
    if (this.destination) this.run(this.destination, deltaTime)
    if ((this.state === "attack" || this.state === "hurt") && !player.finished) return
    this.state = this.destination ? "run" : "idle"
    player.play(PLAYER[this.state])
    if (this.state === "run") this.particles.trail(player, deltaTime, 150)
  }

  private run({ position, attack }: { position: Vector2; attack: boolean }, deltaTime: number): void {
    const { player } = this
    const rest = distance(player, position)
    const step = RUN_SPEED * deltaTime
    if (rest <= step) {
      player.x = position.x
      player.y = position.y
      this.destination = null
      if (attack) this.attack()
      return
    }
    player.direction = directionTo(player, position)
    player.x += ((position.x - player.x) / rest) * step
    player.y += ((position.y - player.y) / rest) * step
  }

  private attack(): void {
    if (this.state === "attack" || this.state === "hurt") return
    this.state = "attack"
    this.player.direction = directionTo(this.player, this.slime.sprite)
    this.player.play(PLAYER.attack)
    this.sound.play(SOUNDS.swings[randomInt(0, SOUNDS.swings.length)] ?? SOUNDS.swings[0])
  }

  private updateSlime(deltaTime: number): void {
    const { slime } = this
    const { sprite } = slime
    if (slime.state === "death") {
      if (sprite.finished) this.spawnSlime()
      return
    }
    slime.attackTimer += deltaTime
    if (slime.state === "attack" && sprite.finished) {
      slime.state = "idle"
      sprite.play(SLIMES[slime.type].idle)
    } else if (slime.state === "idle" && slime.attackTimer >= SLIME_ATTACK_INTERVAL) {
      slime.state = "attack"
      slime.attackTimer = 0
      sprite.direction = directionTo(sprite, this.player)
      sprite.play(SLIMES[slime.type].attack)
    }
  }

  private checkHits(): void {
    if (this.slime.state === "death") return
    if (this.state === "attack") {
      if (circlesOverlap(this.swordArea(), this.slimeBody)) this.killSlime()
    } else if (this.state !== "hurt") {
      if (circlesOverlap(this.playerBody, this.slimeBody)) this.hurt(30, 0.2, 0.01)
      else if (this.slime.state === "attack" && this.slimeAttackHits()) this.hurt(50, 0.3, 0.015)
    }
  }

  private swordArea(): Body {
    const { x, y, direction } = this.player
    const forward = { down: 23, up: 13, left: 20, right: 20 }[direction] * this.scale
    const vector = VECTORS[direction]
    return circle({ x: x + vector.x * forward, y: y + vector.y * forward }, this.reach * this.scale)
  }

  /** Every slime type attacks a different area. */
  private slimeAttackHits(): boolean {
    const { scale, playerBody } = this
    const { type, sprite } = this.slime
    switch (type) {
      case 1: {
        // Sprays upwards.
        const [width, height] = [120 * scale, 60 * scale]
        const bottom = sprite.y + 14 * scale
        return circleHitsRect(playerBody, { x: sprite.x - width / 2, y: bottom - height, width, height })
      }
      case 2: {
        // Dashes forward.
        const vector = VECTORS[sprite.direction]
        const center = { x: sprite.x + vector.x * 20 * scale, y: sprite.y + vector.y * 20 * scale }
        return circlesOverlap(playerBody, circle(center, 35 * scale))
      }
      case 3:
        // Burns everything around it.
        return circlesOverlap(playerBody, circle(sprite, 50 * scale))
    }
  }

  private killSlime(): void {
    this.slime.state = "death"
    this.slime.sprite.play(SLIMES[this.slime.type].death)
    this.sound.play(SOUNDS.blood, { volume: 0.3 })
  }

  private hurt(push: number, shakeTime: number, shakeIntensity: number): void {
    const { player } = this
    this.health--
    this.heartTime = 0
    this.field.shake(shakeTime, shakeIntensity)

    const { sprite } = this.slime
    const gap = distance(player, sprite)
    if (gap > 0) {
      const { x, y } = player
      const pushed = { x: x + ((x - sprite.x) / gap) * push, y: y + ((y - sprite.y) / gap) * push }
      Object.assign(player, this.insideField(pushed))
    }

    if (this.health > 0) {
      this.state = "hurt"
      player.play(PLAYER.hurt)
      return
    }
    this.state = "death"
    this.destination = null
    player.play(PLAYER.death)
    this.music?.stop()
    this.sound.play(SOUNDS.lose)
  }

  private updateFootsteps(): void {
    const running = this.state === "run"
    if (running && !this.footsteps) {
      this.footsteps = this.sound.play(SOUNDS.footstep, { volume: 0.3, rate: 1.3, loop: true })
    } else if (!running) {
      this.footsteps?.stop()
      this.footsteps = null
    }
  }

  private draw(deltaTime = 0): void {
    // The field and the pictures may report before the game is set up.
    if (!this.slime) return
    const { field, scale, player, pictures } = this
    const { ctx } = field
    field.begin(deltaTime)
    this.particles.draw(ctx)

    // Whoever stands further down is in front.
    const characters = [
      { sprite: player, scale: PLAYER_SCALE * scale },
      { sprite: this.slime.sprite, scale: SLIME_SCALE * scale },
    ]
    const feet = (character: (typeof characters)[number]) => character.sprite.y + (FRAME_SIZE * character.scale) / 2
    characters.sort((a, b) => feet(a) - feet(b))
    for (const character of characters) character.sprite.draw(ctx, pictures, character.scale)

    this.drawHearts()
    this.drawTaps()
  }

  private drawHearts(): void {
    for (let i = 0; i < MAX_HEALTH; i++) {
      const losing = i === this.health ? Math.max(0, 2 - Math.floor(this.heartTime / HEART_FRAME_TIME)) : 0
      const picture = this.pictures.get(HEARTS[i < this.health ? 2 : losing] ?? HEARTS[0])
      if (picture) this.field.ctx.drawImage(picture, 20 + i * 40, 20, picture.width / 2, picture.height / 2)
    }
  }

  /** Rings that grow and fade where the player tapped. */
  private drawTaps(): void {
    const { ctx } = this.field
    const palette = gamePalette()
    for (const { position, attack, time } of this.taps) {
      const progress = 1 - (1 - time / TAP_TIME) ** 3
      const radius = (attack ? 25 : 40) * (0.5 + 0.8 * progress)
      ctx.globalAlpha = 1 - progress
      ctx.strokeStyle = attack ? palette.enemy : palette.target
      ctx.lineWidth = attack ? 3 : 4
      ctx.beginPath()
      ctx.arc(position.x, position.y, radius, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
}
