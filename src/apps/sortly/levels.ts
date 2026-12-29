import { isSealed, type Board, type Layer, type Tube } from "@/apps/sortly/rules"
import { solve } from "@/apps/sortly/solver"

export type Feature = "hidden" | "ice" | "small" | "lock"

/** The level that introduces each feature (with its card); from there on it comes back now and then. */
export const FEATURE_LEVELS: Record<Feature, number> = { hidden: 8, ice: 15, small: 25, lock: 35 }

export const FEATURES = Object.keys(FEATURE_LEVELS) as Feature[]

/** The feature a level introduces, if any. */
export function introOf(level: number): Feature | null {
  return FEATURES.find((feature) => FEATURE_LEVELS[feature] === level) ?? null
}

export const CAPACITY = 4
/** As many as the palette has liquids. */
const MAX_COLORS = 8

/** Level 1 teaches the rules in two moves: red onto red, then yellow onto yellow. */
const TUTORIAL: Board = {
  tubes: [tube([0, 0, 0, 1]), tube([1, 1, 1]), tube([0])],
  counts: [4, 4],
}

function tube(colors: number[], capacity = CAPACITY): Tube {
  return { layers: colors.map((color) => ({ color, hidden: false })), capacity, ice: 0, lock: null }
}

/** A small, fast random generator, so every level is the same on every device. */
function randomOf(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

type Random = () => number
const pick = (random: Random, count: number) => Math.floor(random() * count)

function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = pick(random, i + 1)
    const item = items[i]
    const other = items[j]
    if (item === undefined || other === undefined) continue
    items[i] = other
    items[j] = item
  }
  return items
}

export type LevelPlan = { colors: number; features: Feature[] }

/** How many colours and which features a level has: harder step by step, features from their level on. */
export function planOf(level: number, random: Random = randomOf(level * 7919)): LevelPlan {
  const colors = Math.min(MAX_COLORS, level <= 4 ? level : level <= 7 ? 5 : level <= 20 ? 6 : level <= 40 ? 7 : 8)
  const features = FEATURES.filter((feature) => {
    const start = FEATURE_LEVELS[feature]
    if (level === start) return true
    // Right after its introduction a feature is in most levels, later in about every second one.
    return level > start && random() < (level < start + 5 ? 0.8 : 0.45)
  })
  return { colors, features }
}

function build(level: number, random: Random): Board {
  const { colors, features } = planOf(level, random)
  // Small tubes hold a colour with fewer layers; they are full at the start like the others.
  const capacities = Array.from({ length: colors }, () => CAPACITY)
  if (features.includes("small")) {
    const smalls = level === FEATURE_LEVELS.small ? 2 : 1 + pick(random, 2)
    for (let i = 0; i < smalls && i < capacities.length; i++) capacities[i] = 2 + pick(random, 2)
  }
  shuffle(capacities, random)
  const counts = capacities.slice()
  const layers: Layer[] = shuffle(
    counts.flatMap((count, color) => Array.from({ length: count }, () => ({ color, hidden: false }))),
    random
  )
  const tubes: Tube[] = capacities.map((capacity) => ({
    layers: layers.splice(0, capacity),
    capacity,
    ice: 0,
    lock: null,
  }))
  const empties = level <= 2 ? 1 : 2
  for (let i = 0; i < empties; i++) tubes.push(tube([]))

  const filled = tubes.filter((t) => t.layers.length > 0)
  if (features.includes("hidden")) {
    for (const t of shuffle(filled.slice(), random).slice(0, Math.max(2, Math.ceil(filled.length / 2)))) {
      t.layers.forEach((layer, index) => (layer.hidden = index < t.layers.length - 1))
    }
  }
  if (features.includes("ice")) {
    const frozen = filled[pick(random, filled.length)]
    if (frozen) frozen.ice = 3 + pick(random, 4)
  }
  if (features.includes("lock")) {
    const locked = filled.find((t) => t.ice === 0 && t.layers.length > 1)
    if (locked) {
      const others = counts.map((_, color) => color).filter((color) => !locked.layers.some((l) => l.color === color))
      locked.lock = others[pick(random, others.length)] ?? null
    }
  }
  return { tubes, counts }
}

/** Fewest moves a generated level needs, so none is solved by chance. */
const MIN_MOVES = 3

/** Builds level `level` (1, 2, …): the same board every time, always solvable. */
export function createLevel(level: number): Board {
  if (level <= 1) return structuredClone(TUTORIAL)
  for (let attempt = 0; ; attempt++) {
    const random = randomOf(level * 104729 + attempt * 7)
    const board = build(level, random)
    if (board.tubes.some((_, index) => isSealed(board, index))) continue
    const solution = solve(board)
    if (solution && solution.length >= MIN_MOVES) return board
  }
}
