import { canPour, isSealed, isUsable, topRun, type Board, type Layer, type Tube } from "@/apps/sortly/rules"
import { solve } from "@/apps/sortly/solver"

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
   * The hardest layout: two phials more than colours, none of them empty (the room is spread over all of them,
   * so the player must make room first), the fixed phial tall in the middle, cabinets around two phials.
   */
  uneven: boolean
}

/** The first level of each step and what it brings: harder step by step, see the design's difficulty table. */
const STEPS: { from: number; colors: number; hiddenShare: number; extras: [number, number] }[] = [
  { from: 1, colors: 2, hiddenShare: 0, extras: [0, 0] },
  { from: 5, colors: 5, hiddenShare: 0, extras: [0, 0] },
  { from: 8, colors: 6, hiddenShare: 0.25, extras: [0, 0] },
  { from: 15, colors: 6, hiddenShare: 0.3, extras: [0, 1] },
  { from: 25, colors: 7, hiddenShare: 0.3, extras: [0, 1] },
  { from: 35, colors: 7, hiddenShare: 0.35, extras: [1, 2] },
  { from: 45, colors: 8, hiddenShare: 0.35, extras: [1, 2] },
  { from: 55, colors: 8, hiddenShare: 0.4, extras: [2, 2] },
  { from: 80, colors: 9, hiddenShare: 0.45, extras: [2, 3] },
  // Every feature at once.
  { from: HARDEST_LEVEL, colors: 10, hiddenShare: 0.5, extras: [5, 5] },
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
    uneven: level >= HARDEST_LEVEL,
  }
}

function build(level: number, plan: LevelPlan, random: Random): Board {
  const { colors, features, hiddenShare, keys, uneven } = plan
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
  const fixed = features.includes("fixed")
  let tubes: Tube[]
  let filled: Tube[]
  if (uneven) {
    // Two more phials than colours, none empty: the fixed one stands tall in the middle and starts with one or two
    // layers of a single colour (nothing ever leaves it), the others get random heights.
    let stand: Tube | null = null
    if (fixed) {
      const choices = counts.map((_, c) => c).filter((c) => (counts[c] ?? 0) >= 2)
      const color = choices[pick(random, choices.length)] ?? 0
      const base = layers.filter((layer) => layer.color === color).slice(0, 1 + pick(random, 2))
      for (const layer of base) layers.splice(layers.indexOf(layer), 1)
      stand = { ...tube([]), layers: base, fixed: true, tall: true }
    }
    const sizes = [...capacities, CAPACITY, CAPACITY]
    const fills = sizes.slice()
    let spare = fills.reduce((sum, fill) => sum + fill, 0) - layers.length
    while (spare > 0) {
      const index = pick(random, fills.length)
      if ((fills[index] ?? 0) <= 1) continue
      fills[index] = (fills[index] ?? 0) - 1
      spare--
    }
    filled = sizes.map((capacity, index) => ({ ...tube([], capacity), layers: layers.splice(0, fills[index] ?? 0) }))
    tubes = stand ? [...filled, stand] : filled.slice()
  } else {
    tubes = capacities.map((capacity) => ({ ...tube([], capacity), layers: layers.splice(0, capacity) }))
    filled = tubes.slice()
    // A fixed phial takes one of the two empty ones from its introduction on, so it makes levels harder.
    const empties = level <= 2 ? 1 : fixed && level > FEATURE_LEVELS.fixed ? 1 : 2
    for (let i = 0; i < empties; i++) tubes.push(tube([]))
    if (fixed) tubes.push({ ...tube([]), fixed: true })
  }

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
    const free = (t: Tube | undefined): t is Tube => !!t && t.ice === 0 && t.lock === null && t.vault === null
    for (let k = 0; k < keys; k++) {
      // On the hardest levels a cabinet stands around two neighbours on one shelf (the layout puts two phials on
      // each side of the tall one, so 0 and 1, 2 and 3, … stand side by side).
      const pairs = filled
        .map((t, index) => [t, filled[index ^ 1]] as const)
        .filter(([a, b], index) => index % 2 === 0 && free(a) && free(b))
        .map(([a, b]) => [a, b].filter(free))
      const vaulted = uneven
        ? pairs[pick(random, pairs.length)]
        : shuffle(filled.filter(free), random).slice(0, 1)
      const color = vaultColors[k]
      if (!vaulted || vaulted.length === 0 || color === undefined) break
      // The key lies in a visible layer below the top of another phial.
      const spots = filled
        .filter((t) => !vaulted.includes(t))
        .flatMap((t) => t.layers.slice(0, -1).filter((layer) => !layer.hidden && layer.key === undefined))
      const spot = spots[pick(random, spots.length)]
      if (!spot) break
      for (const t of vaulted) t.vault = color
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

/** How many phials could be poured out completely with one move. */
export function emptiableCount(board: Board): number {
  return board.tubes.filter((t, from) => {
    if (t.layers.length === 0 || !isUsable(board, from) || topRun(t) !== t.layers.length) return false
    return board.tubes.some((target, to) => canPour(board, from, to) && target.capacity - target.layers.length >= t.layers.length)
  }).length
}

/** Builds level `level` (1, 2, …): the same board every time, always solvable. */
export function createLevel(level: number): Board {
  if (level <= 1) return structuredClone(TUTORIAL)
  const { uneven } = planOf(level)
  for (let attempt = 0; ; attempt++) {
    const board = candidateOf(level, attempt)
    if (board.tubes.some((_, index) => isSealed(board, index))) continue
    // With no empty phial, at most one can be emptied right away: the player has to work for the room.
    if (uneven && emptiableCount(board) > 1) continue
    // Boards the solver cannot sort quickly are dropped, so building stays fast on a phone.
    if (solve(board, SEARCH_LIMIT)) return board
  }
}
