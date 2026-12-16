import { describe, expect, it } from "vitest"

import { moveAgainstBlocks } from "@/apps/rescue/game"
import { LEVELS } from "@/apps/rescue/levels"

describe.each(LEVELS.map((level, index) => [index + 1, level] as const))("level %i", (_number, level) => {
  const { columns, rows, home, blocks, targets, enemies } = level

  it("uses existing cells and keeps blocks apart from everything else", () => {
    const others = [home, ...targets, ...enemies.map(([cell]) => cell)]
    for (const cell of [...blocks, ...others]) expect(cell).toBeLessThan(columns * rows)
    expect(others.filter((cell) => blocks.includes(cell))).toEqual([])
  })

  it("has a way from the start to every target", () => {
    const reached = new Set([home])
    for (const cell of reached) {
      const column = cell % columns
      if (column > 0) visit(cell - 1)
      if (column < columns - 1) visit(cell + 1)
      visit(cell - columns)
      visit(cell + columns)
    }
    function visit(cell: number) {
      if (cell >= 0 && cell < columns * rows && !blocks.includes(cell)) reached.add(cell)
    }
    expect(targets.filter((cell) => !reached.has(cell))).toEqual([])
  })
})

describe("moveAgainstBlocks", () => {
  const bounds = { x: 0, y: 0, width: 1000, height: 1000 }
  const block = { x: 200, y: 0, width: 100, height: 500 }

  it("stops at a block, even with a very fast drag", () => {
    const player = { x: 100, y: 100, size: 50 }
    moveAgainstBlocks(player, { x: 800, y: 0 }, bounds, [block])
    expect(player).toMatchObject({ x: 175, y: 100 })
  })

  it("slides along a block and stays inside the bounds", () => {
    const player = { x: 100, y: 100, size: 50 }
    moveAgainstBlocks(player, { x: 200, y: -300 }, bounds, [block])
    expect(player).toMatchObject({ x: 175, y: 25 })
  })
})
