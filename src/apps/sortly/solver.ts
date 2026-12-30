import { canPour, isSolved, pour, topRun, type Board, type Tube } from "@/apps/sortly/rules"

export type Move = { from: number; to: number }

/** Boards that differ only in the order of their tubes are the same position. */
function keyOf(board: Board): string {
  return board.tubes
    .map(({ layers, capacity, ice, lock, vault, fixed }: Tube) =>
      `${capacity}${ice}${lock ?? "-"}${vault ?? "-"}${fixed ? "f" : ""}:${layers
        .map((layer) => (layer.hidden ? "?" : "") + layer.color + (layer.key === undefined ? "" : `k${layer.key}`))
        .join(",")}`
    )
    .sort()
    .join("|")
}

/** The moves worth trying, most promising first. */
function movesOf(board: Board): Move[] {
  const moves: { move: Move; score: number }[] = []
  board.tubes.forEach((source, from) => {
    const run = topRun(source)
    // Moving a tube of one colour into an empty one changes nothing, unless it frees a key.
    const onlyOneColor = run === source.layers.length && source.layers.every((layer) => layer.key === undefined)
    const emptyTried = new Set<string>()
    board.tubes.forEach((target, to) => {
      if (!canPour(board, from, to)) return
      const empty = target.layers.length === 0
      // A fixed tube keeps what it gets, so filling one is a real choice.
      const kind = `${target.capacity}${target.fixed ? "f" : ""}`
      if (empty && ((onlyOneColor && !target.fixed) || emptyTried.has(kind))) return
      if (empty) emptyTried.add(kind)
      const fits = target.capacity - target.layers.length >= run
      moves.push({ move: { from, to }, score: (empty ? 0 : 2) + (fits ? 1 : 0) })
    })
  })
  return moves.sort((a, b) => b.score - a.score).map(({ move }) => move)
}

/**
 * Searches a way to sort the board (depth first, every position once), knowing the hidden colours.
 * Returns the moves and how many positions it looked at, or null if there is none within `limit` positions.
 */
export function search(board: Board, limit = 60_000): { moves: Move[]; explored: number } | null {
  const seen = new Set<string>([keyOf(board)])
  const path: Move[] = []
  const stack: { board: Board; moves: Move[] }[] = [{ board, moves: movesOf(board) }]
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]
    if (!frame) break
    if (isSolved(frame.board)) return { moves: path, explored: seen.size }
    const move = frame.moves.shift()
    if (!move) {
      stack.pop()
      path.pop()
      continue
    }
    const result = pour(frame.board, move.from, move.to)
    if (!result) continue
    const key = keyOf(result.board)
    if (seen.has(key)) continue
    if (seen.size >= limit) return null
    seen.add(key)
    path.push(move)
    stack.push({ board: result.board, moves: movesOf(result.board) })
  }
  return null
}

/** The moves that sort the board, or null. */
export function solve(board: Board, limit?: number): Move[] | null {
  return search(board, limit)?.moves ?? null
}
