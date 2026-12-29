import { canPour, isSolved, pour, topRun, type Board, type Tube } from "@/apps/sortly/rules"

export type Move = { from: number; to: number }

/** Boards that differ only in the order of their tubes are the same position. */
function keyOf(board: Board): string {
  return board.tubes
    .map(({ layers, capacity, ice, lock }: Tube) =>
      `${capacity}${ice}${lock ?? "-"}:${layers.map((layer) => (layer.hidden ? "?" : "") + layer.color).join(",")}`
    )
    .sort()
    .join("|")
}

/** The moves worth trying, most promising first. */
function movesOf(board: Board): Move[] {
  const moves: { move: Move; score: number }[] = []
  board.tubes.forEach((source, from) => {
    const run = topRun(source)
    // Moving a tube of one colour into an empty one changes nothing.
    const onlyOneColor = run === source.layers.length
    const emptyTried = new Set<number>()
    board.tubes.forEach((target, to) => {
      if (!canPour(board, from, to)) return
      const empty = target.layers.length === 0
      if (empty && (onlyOneColor || emptyTried.has(target.capacity))) return
      if (empty) emptyTried.add(target.capacity)
      const fits = target.capacity - target.layers.length >= run
      moves.push({ move: { from, to }, score: (empty ? 0 : 2) + (fits ? 1 : 0) })
    })
  })
  return moves.sort((a, b) => b.score - a.score).map(({ move }) => move)
}

/**
 * Searches a way to sort the board (depth first, every position once), knowing the hidden colours.
 * Returns the moves, or null if there is none within `limit` positions.
 */
export function solve(board: Board, limit = 60_000): Move[] | null {
  const seen = new Set<string>([keyOf(board)])
  const path: Move[] = []
  const stack: { board: Board; moves: Move[] }[] = [{ board, moves: movesOf(board) }]
  while (stack.length > 0) {
    const frame = stack[stack.length - 1]
    if (!frame) break
    if (isSolved(frame.board)) return path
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
