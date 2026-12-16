import { describe, expect, it } from "vitest"

import { FIELD, PLAYER_SIZE, Run } from "@/apps/dash/run"

const FLOOR = FIELD.height - PLAYER_SIZE

/** Plays with the given jumps (scrolled distances) and returns the run when it is over. */
function play(jumps: number[], fps = 60): Run {
  const run = new Run()
  const pending = [...jumps]
  for (let i = 0; i < fps * 60 && run.outcome === "running"; i++) {
    if (pending[0] !== undefined && run.scrolled >= pending[0]) {
      run.jump()
      pending.shift()
    }
    run.update(1 / fps)
  }
  return run
}

/** Finds jumps that lead to the goal: depth-first search over the moments the player can jump. */
function solve(): number[] | null {
  const search = (jumps: number[], from: number): number[] | null => {
    const end = play(jumps)
    if (end.outcome === "finished") return jumps
    for (let at = Math.floor(end.scrolled / 10) * 10; at >= from; at -= 10) {
      if (end.scrolled - at > 260) break
      if (play([...jumps, at]).scrolled <= end.scrolled) continue
      const solution = search([...jumps, at], at + 10)
      if (solution) return solution
    }
    return null
  }
  return search([], 0)
}

describe("Run", () => {
  it.each([30, 60, 120])("jumps 85 pixels high and back to the floor at %i fps", (fps) => {
    const run = new Run()
    run.jump()
    let top = run.y
    for (let i = 0; i < fps * 0.7; i++) {
      run.update(1 / fps)
      top = Math.min(top, run.y)
    }
    expect(FLOOR - top).toBeGreaterThan(80)
    expect(FLOOR - top).toBeLessThanOrEqual(85)
    expect(run.y).toBe(FLOOR)
  })

  it("does not jump again in the air", () => {
    const run = new Run()
    run.jump()
    run.update(0.1)
    const twin = new Run()
    twin.jump()
    twin.update(0.1)
    twin.jump()
    run.update(0.05)
    twin.update(0.05)
    expect(twin.y).toBe(run.y)
  })

  it("crashes into the first spike without a jump", () => {
    const run = play([])
    expect(run.outcome).toBe("crashed")
    expect(run.scrolled).toBeGreaterThan(1400)
  })

  it("can be finished", () => {
    const jumps = solve()
    expect(jumps).not.toBeNull()
    expect(play(jumps ?? []).outcome).toBe("finished")
  })
})
