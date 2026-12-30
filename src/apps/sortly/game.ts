import { drawKey, drawPointer, drawTube, liquidTop, mix, tubeHeight, TUBE_WIDTH, type Segment, type TubeLook } from "@/apps/sortly/draw"
import { createLevel } from "@/apps/sortly/levels"
import {
  canPour, hasMove, isLocked, isSealed, isSolved, isUsable, pour, type Board, type Pour,
} from "@/apps/sortly/rules"
import { solve } from "@/apps/sortly/solver"
import { Field } from "@/game/field"
import { GameLoop } from "@/game/loop"
import { gamePalette, type GamePalette } from "@/game/palette"
import { Particles } from "@/game/particles"

export type Hint = "select" | "pour"

export type Progress = { level: number; moves: number; canUndo: boolean; hint: Hint | null }

type GameEvents = {
  onProgress: (progress: Progress) => void
  onWin: (moves: number) => void
  onStuck: () => void
}

/** Where a tube stands, in game units: its mouth (top centre) and its size. */
type Slot = { x: number; y: number; height: number }

/**
 * What a tube shows besides the board: lifted, shaking, its cork popping in, a layer flashing,
 * and its vault, which stays until the key has flown there and the doors have slid open.
 */
type Visual = { lift: number; shake: number; cork: number; flash: number; vault: number | null; doors: number; opening: boolean }

type PourAnimation = { before: Board; pour: Pour; time: number; poured: boolean }

/** A key on its way from the tube its layer was poured into to its vault. */
type KeyFlight = { from: number; to: number; color: number; time: number }

// Design units (the phial is 56 wide) and seconds.
const GAP = 18
/** Shelf plus room for a lifted tube and its vault above the next row. */
const ROW_GAP = 58
/** Room above the top row for a lifted tube and its cork. */
const HEADROOM = 40
const MARGIN = 12
/** The shelf below a row, from the phials' bottom to its lower edge. */
const SHELF = 18
const LIFT = 26
const MAX_SCALE = 1.5
const FLY_TIME = 0.18
const POUR_TIME = 0.3
const BACK_TIME = 0.18
const SHAKE_TIME = 0.32
const CORK_TIME = 0.35
const FLASH_TIME = 0.45
const KEY_TIME = 0.55
const DOOR_TIME = 0.35
/** Steep enough that the mouth is clearly below the bottom, upright enough to stay in the field. */
const POUR_ANGLE = (120 * Math.PI) / 180
const WIN_DELAY = 0.7

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

const pourTimeOf = (animation: PourAnimation) => POUR_TIME + 0.05 * animation.pour.amount
const involves = (animation: PourAnimation, index: number) =>
  animation.pour.from === index || animation.pour.to === index

/**
 * Tap a phial, then another one: the top colour flows over if it matches and fits.
 * The board changes at once, so the next pour can be tapped while one still runs;
 * pours of other phials run alongside, a running pour of the same phials ends at once.
 */
export class Game {
  private field: Field
  private events: GameEvents
  private loop = new GameLoop((deltaTime) => this.update(deltaTime))
  private particles = new Particles()
  private level: number
  private start!: Board
  private board!: Board
  private history: Board[] = []
  private moves = 0
  private selected: number | null = null
  private visuals: Visual[] = []
  private slots: Slot[] = []
  private shelves: { x: number; y: number; width: number }[] = []
  private scale = 1
  private animations: PourAnimation[] = []
  private flights: KeyFlight[] = []
  private playing = false
  private time = 0
  private winIn: number | null = null
  private hintTube: number | null = null

  constructor(canvas: HTMLCanvasElement, level: number, events: GameEvents) {
    this.events = events
    this.level = level
    this.field = new Field(canvas, "fill", () => {
      this.layout()
      this.draw()
    })
    this.field.surface.addEventListener("pointerdown", this.onPointerDown)
    this.load(level)
  }

  /** Lets the player play (after a card). */
  play(): void {
    this.playing = true
    this.loop.start()
  }

  /** Shows the next level; call play() to start it (maybe after its card). */
  next(): void {
    this.load(this.level + 1)
  }

  /** Shows any level, e.g. after a jump; call play() to start it. */
  goTo(level: number): void {
    this.finishAnimations()
    this.playing = false
    this.load(level)
  }

  restart(): void {
    this.finishAnimations()
    this.board = this.start
    this.history = []
    this.moves = 0
    this.selected = null
    this.winIn = null
    this.resetVisuals()
    this.report()
    this.play()
  }

  undo(): void {
    this.finishAnimations()
    const previous = this.history.pop()
    if (!previous) return
    this.board = previous
    this.moves = Math.max(0, this.moves - 1)
    this.selected = null
    this.winIn = null
    this.visuals.forEach((visual, index) => {
      if (!isSealed(previous, index)) visual.cork = 0
      visual.vault = previous.tubes[index]?.vault ?? null
      visual.doors = 1
      visual.opening = false
    })
    this.report()
    this.play()
  }

  dispose(): void {
    this.loop.stop()
    this.field.surface.removeEventListener("pointerdown", this.onPointerDown)
    this.field.dispose()
  }

  private load(level: number): void {
    this.level = level
    this.start = createLevel(level)
    this.board = this.start
    this.history = []
    this.moves = 0
    this.selected = null
    this.animations = []
    this.flights = []
    this.winIn = null
    this.particles.clear()
    this.resetVisuals()
    this.layout()
    this.report()
    this.draw()
  }

  private resetVisuals(): void {
    this.visuals = this.board.tubes.map((tube, index) => ({
      lift: 0, shake: 0, cork: isSealed(this.board, index) ? 1 : 0, flash: 0, vault: tube.vault, doors: 1, opening: false,
    }))
  }

  private report(): void {
    this.hintTube = null
    let hint: Hint | null = null
    // The first level shows which phial to tap next.
    if (this.level === 1 && !isSolved(this.board)) {
      const move = solve(this.board)?.[0]
      if (move) {
        hint = this.selected === null ? "select" : "pour"
        this.hintTube = this.selected === null ? move.from : this.selected === move.from ? move.to : move.from
      }
    }
    this.events.onProgress({ level: this.level, moves: this.moves, canUndo: this.history.length > 0, hint })
  }

  /** Rows of phials on shelves: as many rows as make the phials largest. */
  private layout(): void {
    const { width, height } = this.field
    const tubes = this.board.tubes
    const arrangement = (rowCount: number) => {
      const perRow = Math.ceil(tubes.length / rowCount)
      const rows = Array.from({ length: rowCount }, (_, row) => tubes.slice(row * perRow, (row + 1) * perRow))
      const rowHeights = rows.map((row) => Math.max(...row.map((tube) => tubeHeight(tube.capacity))))
      const designWidth = perRow * TUBE_WIDTH + (perRow - 1) * GAP + 2 * MARGIN
      const designHeight = HEADROOM + rowHeights.reduce((sum, h) => sum + h, 0) + (rowCount - 1) * ROW_GAP + SHELF + 2 * MARGIN
      return { rows, rowHeights, designHeight, scale: Math.min(width / designWidth, height / designHeight, MAX_SCALE) }
    }
    const rowCounts = [1, 2, 3, 4].filter((count) => count <= tubes.length && Math.ceil(tubes.length / count) * (count - 1) < tubes.length)
    const best = rowCounts.map(arrangement).reduce((a, b) => (b.scale > a.scale + 0.001 ? b : a))
    const { rows, rowHeights, designHeight, scale } = best
    this.scale = scale
    let bottom = (height - designHeight * scale) / 2 + (MARGIN + HEADROOM) * scale
    this.slots = []
    this.shelves = []
    rows.forEach((row, rowIndex) => {
      bottom += (rowHeights[rowIndex] ?? 0) * scale
      const rowWidth = (row.length * TUBE_WIDTH + (row.length - 1) * GAP) * scale
      const left = (width - rowWidth) / 2
      row.forEach((tube, column) => {
        const h = tubeHeight(tube.capacity) * scale
        this.slots.push({ x: left + (column * (TUBE_WIDTH + GAP) + TUBE_WIDTH / 2) * scale, y: bottom - h, height: h })
      })
      this.shelves.push({ x: left - 14 * scale, y: bottom + 10 * scale, width: rowWidth + 28 * scale })
      bottom += ROW_GAP * scale
    })
  }

  private tubeAt(x: number, y: number): number | null {
    const halfWidth = ((TUBE_WIDTH + GAP) / 2) * this.scale
    const index = this.slots.findIndex(
      (slot) => Math.abs(x - slot.x) <= halfWidth && y >= slot.y - 40 * this.scale && y <= slot.y + slot.height + 20 * this.scale
    )
    return index < 0 ? null : index
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (!this.playing) return
    const { x, y } = this.field.toField(event)
    const index = this.tubeAt(x, y)
    const { board } = this
    const visual = index === null ? null : this.visuals[index]
    // A vault stays shut for the player until its key has arrived, though the board opened it already.
    const shut = (i: number) => (this.visuals[i]?.vault ?? null) !== null
    const fillable = (i: number) =>
      isUsable(board, i) && !shut(i) && !board.tubes[i]?.fixed && (board.tubes[i]?.layers.length ?? 0) > 0
    if (index === null || !visual) {
      this.selected = null
    } else if (this.selected === null) {
      if (fillable(index)) this.selected = index
      else visual.shake = SHAKE_TIME
    } else if (this.selected === index) {
      this.selected = null
    } else if (canPour(board, this.selected, index) && !shut(index)) {
      this.pour(this.selected, index)
      return
    } else if (fillable(index) && !isLocked(board, index)) {
      this.selected = index
    } else {
      visual.shake = SHAKE_TIME
      this.selected = null
    }
    this.report()
  }

  private pour(from: number, to: number): void {
    const result = pour(this.board, from, to)
    if (!result) return
    // A phial pours or is poured into only once at a time: a running pour of it ends now.
    for (const running of this.animations) {
      if (!involves(running, from) && !involves(running, to)) continue
      if (!running.poured) this.endPour(running, true)
    }
    this.animations = this.animations.filter((running) => !involves(running, from) && !involves(running, to))
    this.animations.push({ before: this.board, pour: result.pour, time: 0, poured: false })
    this.history.push(this.board)
    this.board = result.board
    this.moves++
    this.selected = null
    this.report()
  }

  /** Ends all running pours and flying keys at once, e.g. for undo. */
  private finishAnimations(): void {
    for (const animation of this.animations) {
      if (!animation.poured) this.endPour(animation, false)
    }
    this.animations = []
    for (const flight of this.flights) this.openVault(flight.to)
    this.flights = []
  }

  private openVault(index: number): void {
    const visual = this.visuals[index]
    if (!visual) return
    visual.vault = null
    visual.opening = false
  }

  /** After the liquid flowed: corks, flashes and particles. */
  private endPour(animation: PourAnimation, effects: boolean): void {
    animation.poured = true
    const { pour: done } = animation
    const { liquids, ice } = gamePalette()
    for (const index of done.sealed) {
      const visual = this.visuals[index]
      if (visual) visual.cork = effects ? 0.001 : 1
      if (effects) this.burst(index, [liquids[done.color] ?? ice], 26)
    }
    const source = this.visuals[done.from]
    if (done.revealed && source) source.flash = effects ? FLASH_TIME : 0
    for (const { color, tube } of done.opened) {
      if (effects) this.flights.push({ from: done.to, to: tube, color, time: 0 })
      else this.openVault(tube)
    }
    if (effects) {
      for (const index of done.thawed) this.burst(index, [ice, "#ffffff"], 30)
      for (const index of done.unlocked) {
        const lock = animation.before.tubes[index]?.lock
        this.burst(index, [liquids[lock ?? 0] ?? ice], 30)
      }
    }
  }

  /** Once the last liquid has flowed: win or stuck. */
  private checkOutcome(): void {
    if (this.animations.some((animation) => !animation.poured)) return
    if (isSolved(this.board)) {
      this.playing = false
      this.winIn = WIN_DELAY
    } else if (!hasMove(this.board)) {
      this.playing = false
      this.events.onStuck()
    }
  }

  private burst(index: number, colors: string[], count: number): void {
    const slot = this.slots[index]
    if (slot) this.particles.explode({ x: slot.x, y: slot.y + slot.height * 0.4 }, colors, count)
  }

  private update(deltaTime: number): void {
    this.time += deltaTime
    const follow = 1 - Math.exp(-deltaTime * 22)
    this.visuals.forEach((visual, index) => {
      visual.lift += ((this.selected === index ? 1 : 0) - visual.lift) * follow
      visual.shake = Math.max(0, visual.shake - deltaTime)
      visual.flash = Math.max(0, visual.flash - deltaTime)
      if (visual.cork > 0 && visual.cork < 1) visual.cork = Math.min(1, visual.cork + deltaTime / CORK_TIME)
      if (visual.opening) {
        visual.doors = Math.max(0, visual.doors - deltaTime / DOOR_TIME)
        if (visual.doors === 0) {
          visual.vault = null
          visual.opening = false
          visual.doors = 1
        }
      }
    })
    for (const flight of this.flights) {
      flight.time += deltaTime
      if (flight.time < KEY_TIME) continue
      const visual = this.visuals[flight.to]
      if (visual) visual.opening = true
      this.burst(flight.to, [gamePalette().liquids[flight.color] ?? gamePalette().block], 24)
    }
    this.flights = this.flights.filter((flight) => flight.time < KEY_TIME)
    let poured = false
    for (const animation of this.animations) {
      animation.time += deltaTime
      if (!animation.poured && animation.time >= FLY_TIME + pourTimeOf(animation)) {
        this.endPour(animation, true)
        poured = true
      }
    }
    this.animations = this.animations.filter(
      (animation) => animation.time < FLY_TIME + pourTimeOf(animation) + BACK_TIME
    )
    if (poured && this.playing) this.checkOutcome()
    if (this.winIn !== null) {
      this.winIn -= deltaTime
      if (this.winIn <= 0) {
        this.winIn = null
        const { liquids } = gamePalette()
        for (let i = 0; i < this.slots.length; i += 2) this.burst(i, [...liquids], 30)
        this.events.onWin(this.moves)
      }
    }
    this.particles.update(deltaTime)
    this.draw(deltaTime)
  }

  /** The tube as the board (or a running pour) shows it. */
  private lookOf(index: number, board: Board, change = 0, color = 0): TubeLook {
    const tube = board.tubes[index]
    const visual = this.visuals[index]
    const segments: Segment[] = (tube?.layers ?? []).map((layer) => ({ ...layer, amount: 1 }))
    if (change < 0) {
      let rest = -change
      for (let i = segments.length - 1; i >= 0 && rest > 0; i--) {
        const segment = segments[i]
        if (!segment) continue
        const take = Math.min(segment.amount, rest)
        segment.amount -= take
        rest -= take
      }
    } else if (change > 0) {
      segments.push({ color, hidden: false, amount: change })
    }
    return {
      segments: segments.filter((segment) => segment.amount > 0.001),
      capacity: tube?.capacity ?? 4,
      ice: tube?.ice ?? 0,
      lock: isLocked(board, index) ? (tube?.lock ?? null) : null,
      vault: visual?.vault ?? null,
      doors: visual?.doors ?? 1,
      fixed: tube?.fixed ?? false,
      sealed: isSealed(board, index) && (visual?.cork ?? 0) > 0,
      cork: visual?.cork ?? 0,
      flash: visual ? visual.flash / FLASH_TIME : 0,
    }
  }

  private draw(deltaTime = 0): void {
    const { ctx } = this.field
    this.field.begin(deltaTime)
    const palette = gamePalette()
    const s = this.scale

    ctx.fillStyle = palette.surface
    for (const shelf of this.shelves) {
      ctx.beginPath()
      ctx.roundRect(shelf.x, shelf.y, shelf.width, 8 * s, 4 * s)
      ctx.fill()
    }

    const animations = this.animations
    this.slots.forEach((slot, index) => {
      if (animations.some((animation) => animation.pour.from === index)) return
      const visual = this.visuals[index]
      const shake = visual && visual.shake > 0 ? Math.sin(visual.shake * 48) * 4 * s * (visual.shake / SHAKE_TIME) : 0
      const animation = animations.find((running) => running.pour.to === index)
      let look: TubeLook
      if (animation) {
        const flowing = this.flowOf(animation)
        look = flowing < 1
          ? this.lookOf(index, animation.before, flowing * animation.pour.amount, animation.pour.color)
          : this.lookOf(index, this.board)
      } else {
        look = this.lookOf(index, this.board)
      }
      drawTube(ctx, look, { x: slot.x + shake, y: slot.y - (visual?.lift ?? 0) * LIFT * s }, 0, s, palette)
    })

    for (const animation of animations) this.drawPour(animation, palette)
    for (const flight of this.flights) this.drawFlight(flight, palette)

    if (this.hintTube !== null && this.playing && animations.length === 0) {
      const slot = this.slots[this.hintTube]
      const lift = (this.visuals[this.hintTube]?.lift ?? 0) * LIFT * s
      if (slot) drawPointer(ctx, slot.x, slot.y - lift - 26 * s, this.time, s, palette.foreground)
    }
    this.particles.draw(ctx)
  }

  /** The key rises out of the liquid and flies in an arc to its vault. */
  private drawFlight(flight: KeyFlight, palette: GamePalette): void {
    const from = this.slots[flight.from]
    const to = this.slots[flight.to]
    if (!from || !to) return
    const s = this.scale
    const t = ease(Math.min(1, flight.time / KEY_TIME))
    const start = { x: from.x, y: from.y + from.height * 0.4 }
    const end = { x: to.x, y: to.y + to.height * 0.46 }
    const lift = 90 * s * Math.sin(t * Math.PI)
    const x = start.x + (end.x - start.x) * t
    const y = start.y + (end.y - start.y) * t - lift
    drawKey(this.field.ctx, x, y, palette.liquids[flight.color] ?? palette.block, 14 * s)
  }

  /** 0 → 1: how much of the poured liquid has arrived. */
  private flowOf(animation: PourAnimation): number {
    const pourTime = pourTimeOf(animation)
    return Math.min(1, Math.max(0, (animation.time - FLY_TIME) / pourTime))
  }

  private drawPour(animation: PourAnimation, palette: GamePalette): void {
    const { ctx } = this.field
    const s = this.scale
    const { from, to, amount, color } = animation.pour
    const home = this.slots[from]
    const target = this.slots[to]
    if (!home || !target) return
    // The phial lies on the side it comes from, unless there is more room on the other one;
    // where even that is too narrow it shrinks a little while it pours.
    const design = home.height / s
    const reach = design * Math.sin(POUR_ANGLE) + (TUBE_WIDTH / 2) * Math.abs(Math.cos(POUR_ANGLE)) + 8
    const room = { left: target.x, right: this.field.width - target.x }
    let side = home.x >= target.x ? 1 : -1
    if (side === 1 && room.right < reach * s && room.left > room.right) side = -1
    if (side === -1 && room.left < reach * s && room.right > room.left) side = 1
    const pourScale = Math.min(s, ((side === 1 ? room.right : room.left) - 4) / reach)
    const pourAt = { x: target.x + side * 8 * pourScale, y: target.y - 30 * s }
    const homeAt = { x: home.x, y: home.y - LIFT * s }
    const pourTime = pourTimeOf(animation)
    const t = animation.time
    let travel: number
    if (t < FLY_TIME) travel = ease(t / FLY_TIME)
    else if (t < FLY_TIME + pourTime) travel = 1
    else travel = 1 - ease(Math.min(1, (t - FLY_TIME - pourTime) / BACK_TIME))
    const mouth = { x: homeAt.x + (pourAt.x - homeAt.x) * travel, y: homeAt.y + (pourAt.y - homeAt.y) * travel }
    const flowing = this.flowOf(animation)
    const look = flowing < 1
      ? this.lookOf(from, animation.before, -flowing * amount)
      : this.lookOf(from, this.board)

    if (t >= FLY_TIME && t < FLY_TIME + pourTime) {
      // The stream, from the mouth down to the surface in the target.
      const targetLook = this.lookOf(to, animation.before, flowing * amount, color)
      const surface = target.y + liquidTop(targetLook) * s
      const hex = palette.liquids[color] ?? palette.block
      const width = 6 * s
      const gradient = ctx.createLinearGradient(mouth.x - width / 2, 0, mouth.x + width / 2, 0)
      gradient.addColorStop(0, mix(hex, "#000000", 0.2))
      gradient.addColorStop(0.45, mix(hex, "#ffffff", 0.4))
      gradient.addColorStop(1, mix(hex, hex, 0))
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.roundRect(mouth.x - width / 2, mouth.y, width, Math.max(0, surface - mouth.y), width / 2)
      ctx.fill()
    }
    drawTube(ctx, look, mouth, -side * POUR_ANGLE * travel, s + (pourScale - s) * travel, palette)
  }
}
