/**
 * One layer of liquid; `color` indexes `gamePalette().liquids`. Hidden layers show their colour once on top.
 * `key` is the colour of a key inside the layer: once the layer is poured out of its tube, the key opens the vaults of that colour.
 */
export type Layer = { color: number; hidden: boolean; key?: number }

export type Tube = {
  /** From the bottom to the top. */
  layers: Layer[]
  capacity: number
  /** Moves until the tube thaws; 0 = not frozen. */
  ice: number
  /** The colour that unlocks the tube once it is sorted (shown as a cloth around it); null = not locked. */
  lock: number | null
  /** The colour of the key that opens the vault (a cabinet, maybe around several tubes); null = no vault. */
  vault: number | null
  /** Stands in a holder: it can be poured into, never out of. */
  fixed: boolean
  /** Stands tall in the middle, through every row (a fixed phial of the hardest levels). */
  tall?: boolean
}

export type Board = {
  tubes: Tube[]
  /** How many layers of each colour there are: a tube is done when it holds all of one colour. */
  counts: number[]
}

/** What one pour changed, for the animation. */
export type Pour = {
  from: number
  to: number
  color: number
  amount: number
  /** The source's new top layer was hidden and shows its colour now. */
  revealed: boolean
  /** Tubes that are done with this pour. */
  sealed: number[]
  /** Tubes whose ice melted with this pour. */
  thawed: number[]
  /** Tubes whose lock opened with this pour. */
  unlocked: number[]
  /** Keys poured free with this pour and the tubes whose vaults they opened, one entry per tube. */
  opened: { color: number; tube: number }[]
}

const topOf = (tube: Tube): Layer | undefined => tube.layers[tube.layers.length - 1]

/** How many visible layers of the top colour lie on top of each other. */
export function topRun(tube: Tube): number {
  const top = topOf(tube)
  if (!top) return 0
  let run = 0
  for (let i = tube.layers.length - 1; i >= 0; i--) {
    const layer = tube.layers[i]
    if (!layer || layer.hidden || layer.color !== top.color) break
    run++
  }
  return run
}

/** Done: the tube holds every layer of one colour. Done tubes are closed with a cork. */
export function isSealed(board: Board, index: number): boolean {
  const tube = board.tubes[index]
  const top = tube && topOf(tube)
  if (!tube || !top) return false
  return tube.layers.length === board.counts[top.color] && topRun(tube) === tube.layers.length
}

export function isColorDone(board: Board, color: number): boolean {
  return board.tubes.some((tube, index) => topOf(tube)?.color === color && isSealed(board, index))
}

export function isLocked(board: Board, index: number): boolean {
  const lock = board.tubes[index]?.lock ?? null
  return lock !== null && !isColorDone(board, lock)
}

/** A tube the player can pour from or into. */
export function isUsable(board: Board, index: number): boolean {
  const tube = board.tubes[index]
  return !!tube && tube.ice === 0 && tube.vault === null && !isLocked(board, index) && !isSealed(board, index)
}

export function canPour(board: Board, from: number, to: number): boolean {
  if (from === to || !isUsable(board, from) || !isUsable(board, to)) return false
  const source = board.tubes[from]
  const target = board.tubes[to]
  const top = source && topOf(source)
  if (!source || !target || !top || source.fixed || target.layers.length >= target.capacity) return false
  const targetTop = topOf(target)
  return !targetTop || targetTop.color === top.color
}

/**
 * Pours as much of the source's top colour as fits; every pour melts one step of ice everywhere,
 * and the keys in the poured layers open their vaults.
 */
export function pour(board: Board, from: number, to: number): { board: Board; pour: Pour } | null {
  if (!canPour(board, from, to)) return null
  const tubes = board.tubes.map((tube) => ({ ...tube, layers: tube.layers.map((layer) => ({ ...layer })) }))
  const source = tubes[from]
  const target = tubes[to]
  if (!source || !target) return null
  const amount = Math.min(topRun(source), target.capacity - target.layers.length)
  const color = topOf(source)?.color ?? 0
  const moved = source.layers.splice(source.layers.length - amount, amount)
  const opened: Pour["opened"] = []
  for (const layer of moved) {
    if (layer.key === undefined) continue
    const key = layer.key
    delete layer.key
    tubes.forEach((vaulted, tube) => {
      if (vaulted.vault !== key) return
      vaulted.vault = null
      opened.push({ color: key, tube })
    })
  }
  target.layers.push(...moved)
  const newTop = topOf(source)
  const revealed = !!newTop?.hidden
  if (newTop) newTop.hidden = false

  const thawed: number[] = []
  tubes.forEach((tube, index) => {
    if (tube.ice === 0) return
    tube.ice--
    if (tube.ice === 0) thawed.push(index)
  })
  const next: Board = { tubes, counts: board.counts }
  const changed = (test: (b: Board, i: number) => boolean) =>
    tubes.map((_, index) => index).filter((index) => !test(board, index) && test(next, index))
  const unlocked = tubes
    .map((_, index) => index)
    .filter((index) => isLocked(board, index) && !isLocked(next, index))
  return { board: next, pour: { from, to, color, amount, revealed, sealed: changed(isSealed), thawed, unlocked, opened } }
}

export function isSolved(board: Board): boolean {
  return board.tubes.every((tube, index) => tube.layers.length === 0 || isSealed(board, index))
}

export function hasMove(board: Board): boolean {
  return board.tubes.some((_, from) => board.tubes.some((_, to) => canPour(board, from, to)))
}

/** Writes a board as text, e.g. "yy?r|rrr|" for tests: one tube per `|`, bottom first, `?` before a hidden layer. */
export function boardToText(board: Board, letters = "yrbgpockdn"): string {
  return board.tubes
    .map((tube) => tube.layers.map((layer) => (layer.hidden ? "?" : "") + (letters[layer.color] ?? "#")).join(""))
    .join("|")
}
