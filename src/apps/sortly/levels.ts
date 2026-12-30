import { isSealed, type Board, type Layer, type Tube } from "@/apps/sortly/rules"
import { search } from "@/apps/sortly/solver"

export type Feature = "hidden" | "ice" | "small" | "lock" | "key" | "fixed"

/** The level that introduces each feature (with its card); from there on it comes back now and then. */
export const FEATURE_LEVELS: Record<Feature, number> = { hidden: 8, ice: 15, small: 25, lock: 35, key: 45, fixed: 55 }

export const FEATURES = Object.keys(FEATURE_LEVELS) as Feature[]

/** From this level on every level is as hard as they get. */
export const HARDEST_LEVEL = 120

/** The feature a level introduces, if any. */
export function introOf(level: number): Feature | null {
  return FEATURES.find((feature) => FEATURE_LEVELS[feature] === level) ?? null
}

export const CAPACITY = 4

/** Level 1 teaches the rules in two moves: red onto red, then yellow onto yellow. */
const TUTORIAL: Board = {
  tubes: [tube([0, 0, 0, 1]), tube([1, 1, 1]), tube([0])],
  counts: [4, 4],
}

function tube(colors: number[], capacity = CAPACITY): Tube {
  return { layers: colors.map((color) => ({ color, hidden: false })), capacity, ice: 0, lock: null, vault: null, fixed: false }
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

export type LevelPlan = {
  colors: number
  features: Feature[]
  /** How likely each layer below the top is hidden, if the level has hidden colours. */
  hiddenShare: number
  /** How many vaults with keys, if the level has keys. */
  keys: number
  /**
   * How many positions the solver must look at before it finds the way: the more dead ends, the harder.
   * (Its solutions are always long, so their length says little.)
   */
  minEffort: number
}

/** The first level of each step and what it brings: harder step by step, see the design's difficulty table. */
const STEPS: { from: number; colors: number; hiddenShare: number; extras: [number, number]; minEffort: number }[] = [
  { from: 1, colors: 2, hiddenShare: 0, extras: [0, 0], minEffort: 3 },
  { from: 5, colors: 5, hiddenShare: 0, extras: [0, 0], minEffort: 16 },
  { from: 8, colors: 6, hiddenShare: 0.25, extras: [0, 0], minEffort: 24 },
  { from: 15, colors: 6, hiddenShare: 0.3, extras: [0, 1], minEffort: 22 },
  { from: 25, colors: 7, hiddenShare: 0.3, extras: [0, 1], minEffort: 28 },
  { from: 35, colors: 7, hiddenShare: 0.35, extras: [1, 2], minEffort: 32 },
  { from: 45, colors: 8, hiddenShare: 0.35, extras: [1, 2], minEffort: 40 },
  { from: 55, colors: 8, hiddenShare: 0.4, extras: [2, 2], minEffort: 34 },
  { from: 80, colors: 9, hiddenShare: 0.45, extras: [2, 3], minEffort: 60 },
  { from: HARDEST_LEVEL, colors: 10, hiddenShare: 0.5, extras: [3, 3], minEffort: 100 },
]

/** How many colours and which features a level has: harder step by step, features from their level on. */
export function planOf(level: number, random: Random = randomOf(level * 7919)): LevelPlan {
  const step = STEPS.findLast((s) => s.from <= level) ?? STEPS[0]
  if (!step) throw new Error("no level steps")
  // The first levels add one colour each.
  const colors = level <= 4 ? Math.max(2, level) : step.colors
  const intro = introOf(level)
  const hidden = level >= FEATURE_LEVELS.hidden && (intro === "hidden" || level >= 80 || random() < 0.6)
  // Ice, small phials, locks, keys and fixed phials: the new one always, then others up to the step's count.
  const [least, most] = step.extras
  let count = least + pick(random, most - least + 1)
  const extras: Feature[] = []
  if (intro && intro !== "hidden") {
    extras.push(intro)
    count = Math.max(count, 1)
  }
  const known = FEATURES.filter((feature) => feature !== "hidden" && feature !== intro && FEATURE_LEVELS[feature] < level)
  extras.push(...shuffle(known, random).slice(0, Math.max(0, count - extras.length)))
  return {
    colors,
    features: [...(hidden ? (["hidden"] as Feature[]) : []), ...extras],
    hiddenShare: step.hiddenShare,
    keys: level >= 80 ? 1 + pick(random, 2) : 1,
    minEffort: step.minEffort,
  }
}

function build(level: number, plan: LevelPlan, random: Random): Board {
  const { colors, features, hiddenShare, keys } = plan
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
  const tubes: Tube[] = capacities.map((capacity) => ({ ...tube([], capacity), layers: layers.splice(0, capacity) }))
  const filled = tubes.slice()
  // A fixed phial takes one of the two empty ones from its introduction on, so it makes levels harder.
  const fixed = features.includes("fixed")
  const empties = level <= 2 ? 1 : fixed && level > FEATURE_LEVELS.fixed ? 1 : 2
  for (let i = 0; i < empties; i++) tubes.push(tube([]))
  if (fixed) tubes.push({ ...tube([]), fixed: true })

  if (features.includes("hidden")) {
    // Hidden layers lie anywhere below the top, a few in every phial.
    for (const t of filled) t.layers.forEach((layer, index) => (layer.hidden = index < t.layers.length - 1 && random() < hiddenShare))
    const first = filled[0]?.layers[0]
    if (first && !filled.some((t) => t.layers.some((layer) => layer.hidden))) first.hidden = true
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
  if (features.includes("key")) {
    const vaultColors = shuffle(counts.map((_, color) => color), random)
    for (let k = 0; k < keys; k++) {
      const vaulted = shuffle(filled.filter((t) => t.ice === 0 && t.lock === null && t.vault === null), random)[0]
      const color = vaultColors[k]
      if (!vaulted || color === undefined) break
      // The key lies in a visible layer below the top of another phial.
      const spots = filled
        .filter((t) => t !== vaulted)
        .flatMap((t) => t.layers.slice(0, -1).filter((layer) => !layer.hidden && layer.key === undefined))
      const spot = spots[pick(random, spots.length)]
      if (!spot) break
      vaulted.vault = color
      spot.key = color
    }
  }
  return { tubes, counts }
}

/** Positions the solver may look at per try; accepted levels need far fewer. */
const SEARCH_LIMIT = 1500

/** One try at building a level; the same for the same level and attempt. */
export function candidateOf(level: number, attempt: number): Board {
  return build(level, planOf(level), randomOf(level * 104729 + attempt * 7))
}

/** Builds level `level` (1, 2, …): the same board every time, always solvable. */
export function createLevel(level: number): Board {
  if (level <= 1) return structuredClone(TUTORIAL)
  const { minEffort } = planOf(level)
  for (let attempt = 0; ; attempt++) {
    const board = candidateOf(level, attempt)
    if (board.tubes.some((_, index) => isSealed(board, index))) continue
    // Boards the solver cannot sort quickly are dropped, so building stays fast on a phone.
    const result = search(board, SEARCH_LIMIT)
    // Should a level be too easy again and again, the next solvable one is taken.
    if (result && (result.explored >= minEffort || attempt >= 40)) return board
  }
}
