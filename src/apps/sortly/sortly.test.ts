import { describe, expect, it } from "vitest"

import { createLevel, emptiableCount, FEATURE_LEVELS, FEATURES, HARDEST_LEVEL, introOf, planOf } from "@/apps/sortly/levels"
import {
  boardToText, canPour, hasMove, isLocked, isSealed, isSolved, pour, topRun, type Board, type Tube,
} from "@/apps/sortly/rules"
import { solve } from "@/apps/sortly/solver"

const LETTERS = "yrbgpockdn"

/** "yy?r" → yellow, yellow, hidden red (bottom first); "y*b" → yellow with a key of blue in it. */
function tube(text: string, extra: Partial<Tube> = {}): Tube {
  const layers = [...text.matchAll(/(\??)(\w)(\*\w)?/g)].map(([, hidden, letter, key]) => ({
    color: LETTERS.indexOf(letter ?? "y"),
    hidden: hidden === "?",
    ...(key ? { key: LETTERS.indexOf(key.slice(1)) } : {}),
  }))
  return { layers, capacity: 4, ice: 0, lock: null, vault: null, fixed: false, ...extra }
}

function board(tubes: Tube[]): Board {
  const counts = Array.from({ length: LETTERS.length }, () => 0)
  for (const t of tubes) for (const layer of t.layers) counts[layer.color] = (counts[layer.color] ?? 0) + 1
  return { tubes, counts }
}

function apply(b: Board, from: number, to: number): Board {
  const result = pour(b, from, to)
  if (!result) throw new Error(`cannot pour ${from} → ${to}`)
  return result.board
}

describe("rules", () => {
  it("pours the whole top colour as far as it fits", () => {
    const b = board([tube("brr"), tube("rb"), tube("")])
    expect(canPour(b, 0, 1)).toBe(false)
    expect(boardToText(apply(b, 0, 2))).toBe("b|rb|rr")
    expect(boardToText(apply(board([tube("yrrr"), tube("bbr"), tube("")]), 0, 1))).toBe("yrr|bbrr|")
  })

  it("never pours onto another colour or into a full tube", () => {
    const b = board([tube("yr"), tube("ry"), tube("bbbb")])
    expect(canPour(b, 0, 1)).toBe(false)
    expect(canPour(b, 0, 2)).toBe(false)
  })

  it("shows a hidden layer once it is on top and stops the top colour there", () => {
    const b = board([tube("?b?rrr"), tube(""), tube("")])
    expect(topRun(b.tubes[0] ?? tube(""))).toBe(2)
    const result = pour(b, 0, 1)
    expect(result?.pour.revealed).toBe(true)
    expect(result && boardToText(result.board)).toBe("?br|rr|")
  })

  it("closes a tube that holds all of one colour", () => {
    const b = board([tube("rrr"), tube("yyyr"), tube("yb"), tube("bbb")])
    const result = pour(b, 1, 0)
    expect(result?.pour.sealed).toEqual([0])
    const next = result?.board ?? b
    expect(isSealed(next, 0)).toBe(true)
    expect(canPour(next, 0, 1)).toBe(false)
  })

  it("thaws a frozen tube one step per move", () => {
    let b = board([tube("rb", { ice: 2 }), tube("b"), tube(""), tube("r")])
    expect(canPour(b, 0, 1)).toBe(false)
    b = apply(b, 1, 2)
    expect(b.tubes[0]?.ice).toBe(1)
    const result = pour(b, 3, 1)
    expect(result?.pour.thawed).toEqual([0])
    expect(result && canPour(result.board, 0, 2)).toBe(true)
  })

  it("opens a lock once its colour is sorted", () => {
    const b = board([tube("yb", { lock: 1 }), tube("rrr"), tube("r"), tube("byy"), tube("")])
    expect(isLocked(b, 0)).toBe(true)
    const result = pour(b, 2, 1)
    expect(result?.pour.unlocked).toEqual([0])
    expect(result && isLocked(result.board, 0)).toBe(false)
  })

  it("opens a vault once the layer with its key is poured out", () => {
    const b = board([tube("rby*p"), tube("pp", { vault: 4 }), tube("pp"), tube("y"), tube("")])
    expect(canPour(b, 2, 1)).toBe(false)
    const result = pour(b, 0, 3)
    expect(result?.pour.opened).toEqual([{ color: 4, tube: 1 }])
    const next = result?.board ?? b
    expect(next.tubes[1]?.vault).toBeNull()
    expect(next.tubes[3]?.layers.some((layer) => layer.key !== undefined)).toBe(false)
    expect(canPour(next, 2, 1)).toBe(true)
  })

  it("opens every vault of the key's colour at once: a cabinet around two phials", () => {
    const b = board([tube("ry*p"), tube("pp", { vault: 4 }), tube("pp", { vault: 4 }), tube("y")])
    const result = pour(b, 0, 3)
    expect(result?.pour.opened).toEqual([{ color: 4, tube: 1 }, { color: 4, tube: 2 }])
    expect(result?.board.tubes.every((t) => t.vault === null)).toBe(true)
  })

  it("opens several vaults with several keys", () => {
    const b = board([tube("ry*py*o"), tube("p", { vault: 4 }), tube("o", { vault: 5 }), tube("")])
    expect(pour(b, 0, 3)?.pour.opened).toEqual([{ color: 4, tube: 1 }, { color: 5, tube: 2 }])
  })

  it("pours into a fixed tube but never out of it", () => {
    const b = board([tube("ry"), tube("y", { fixed: true }), tube("")])
    expect(canPour(b, 0, 1)).toBe(true)
    expect(canPour(b, 1, 2)).toBe(false)
  })

  it("knows a solved and a stuck board", () => {
    expect(isSolved(board([tube("rrrr"), tube("")]))).toBe(true)
    const stuck = board([tube("rbyg"), tube("gyrb"), tube("bgry"), tube("yrgb")])
    expect(isSolved(stuck)).toBe(false)
    expect(hasMove(stuck)).toBe(false)
  })
})

describe("levels", () => {
  it("level 1 is the two-move tutorial", () => {
    expect(solve(createLevel(1))).toHaveLength(2)
  })

  it("introduces every feature at its level", () => {
    for (const feature of FEATURES) {
      expect(introOf(FEATURE_LEVELS[feature])).toBe(feature)
      expect(planOf(FEATURE_LEVELS[feature]).features).toContain(feature)
      expect(planOf(FEATURE_LEVELS[feature] - 1).features).not.toContain(feature)
    }
  })

  it.each([...Array.from({ length: 80 }, (_, index) => index + 2), 100, HARDEST_LEVEL, 124, 150])("level %i is the same every time and solvable", (level) => {
    const start = performance.now()
    const b = createLevel(level)
    expect(performance.now() - start, "built fast enough for a phone").toBeLessThan(400)
    expect(boardToText(createLevel(level))).toBe(boardToText(b))
    expect(solve(b)).not.toBeNull()
    expect(b.tubes.some((_, index) => isSealed(b, index))).toBe(false)
  })

  it("shows every feature in its introduction level", () => {
    expect(createLevel(FEATURE_LEVELS.hidden).tubes.some((t) => t.layers.some((l) => l.hidden))).toBe(true)
    expect(createLevel(FEATURE_LEVELS.ice).tubes.some((t) => t.ice > 0)).toBe(true)
    expect(createLevel(FEATURE_LEVELS.small).tubes.some((t) => t.capacity < 4)).toBe(true)
    expect(createLevel(FEATURE_LEVELS.lock).tubes.some((t) => t.lock !== null)).toBe(true)
    const keyLevel = createLevel(FEATURE_LEVELS.key)
    expect(keyLevel.tubes.some((t) => t.vault !== null)).toBe(true)
    expect(keyLevel.tubes.some((t) => t.layers.some((l) => l.key !== undefined))).toBe(true)
    expect(createLevel(FEATURE_LEVELS.fixed).tubes.some((t) => t.fixed)).toBe(true)
  })

  it("scatters hidden layers and never hides the top", () => {
    const b = createLevel(HARDEST_LEVEL)
    const filled = b.tubes.filter((t) => t.layers.length > 0)
    expect(filled.every((t) => !t.layers[t.layers.length - 1]?.hidden)).toBe(true)
    // Not all of a phial below its top: visible layers lie between hidden ones somewhere.
    expect(filled.some((t) => t.layers.slice(0, -1).some((l) => !l.hidden) && t.layers.some((l) => l.hidden))).toBe(true)
  })

  it("has every feature at once on the hardest stage", () => {
    for (const level of [HARDEST_LEVEL, 137, 200]) {
      expect(planOf(level).colors).toBe(10)
      expect([...planOf(level).features].sort()).toEqual([...FEATURES].sort())
    }
  })

  it.each([HARDEST_LEVEL, 124, 150, 200])("level %i starts without an empty phial and lets at most one be emptied", (level) => {
    const b = createLevel(level)
    expect(b.tubes.every((t) => t.layers.length > 0)).toBe(true)
    expect(emptiableCount(b)).toBeLessThanOrEqual(1)
    // The fixed phial holds one colour only, as nothing ever leaves it.
    const stand = b.tubes.find((t) => t.fixed)
    expect(new Set(stand?.layers.map((l) => l.color)).size).toBe(1)
    // Twelve phials on three rows, two on each side of the tall fixed one in the middle.
    expect(stand?.tall).toBe(true)
    expect(b.tubes.filter((t) => !t.tall)).toHaveLength(12)
    // A cabinet stands around two neighbours on one side of a shelf.
    const vaults = b.tubes.filter((t) => !t.tall).map((t) => t.vault)
    expect(vaults.some((v, i) => v !== null && i % 2 === 0 && vaults[i + 1] === v)).toBe(true)
  })
})
