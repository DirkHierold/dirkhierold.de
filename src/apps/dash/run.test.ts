import { describe, expect, it } from "vitest"

import { SECTIONS } from "@/apps/dash/level"
import { buildCourse, CELL, FIELD, PLAYER_SIZE, Run, type Course } from "@/apps/dash/run"

const FLOOR = FIELD.height - PLAYER_SIZE
const FPS = 60
/** Fewest frames (1/60 s) in which a jump must be timed; 7 is the window of a double spike. */
const FAIR_WINDOW = 7

const copy = (run: Run): Run => Object.assign(Object.create(Run.prototype) as Run, run)

/** Plays until the level has scrolled this far or the run is over. */
function playUntil(run: Run, scrolled: number): void {
  while (run.outcome === "running" && run.scrolled < scrolled) run.update(1 / FPS)
}

/** Plays one frame with or without a jump, then on until the player stands again or the run is over. */
function advance(run: Run, jump: boolean): Run {
  const next = copy(run)
  if (jump) next.jump()
  do next.update(1 / FPS)
  while (next.outcome === "running" && !next.grounded)
  return next
}

/**
 * Searches every frame on the ground for a jump or none. Returns whether the goal can be reached and,
 * along the path that jumps as late as possible, in how many frames in a row each jump leads to the goal.
 */
function analyse(course: Course) {
  const memo = new Map<string, boolean>()
  const wins = (run: Run): boolean => {
    if (run.outcome !== "running") return run.outcome === "finished"
    const key = `${run.scrolled.toFixed(2)}:${run.y}`
    const known = memo.get(key)
    if (known !== undefined) return known
    memo.set(key, false)
    const result = wins(advance(run, false)) || wins(advance(run, true))
    memo.set(key, result)
    return result
  }

  let run = new Run(course)
  const solvable = wins(run)
  const windows: number[] = []
  let waited: Run[] = []
  while (solvable && run.outcome === "running") {
    const later = advance(run, false)
    if (wins(later)) {
      waited.push(run)
      run = later
      continue
    }
    let frames = 1
    for (const earlier of waited.reverse()) {
      if (earlier.y !== run.y || !wins(advance(earlier, true))) break
      frames++
    }
    windows.push(frames)
    waited = []
    run = advance(run, true)
  }
  return { solvable, windows }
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
    const run = new Run()
    playUntil(run, Infinity)
    expect(run.outcome).toBe("crashed")
    expect(run.scrolled).toBeGreaterThan(1400)
  })

  it("lands on a block and runs along it", () => {
    const run = new Run(buildCourse([["      ######"]]))
    playUntil(run, 850)
    run.jump()
    playUntil(run, 1150)
    expect(run.outcome).toBe("running")
    expect(run.y).toBe(FLOOR - CELL)
  })

  it("counts the progress from 0 to 1 when the goal comes into view", () => {
    const run = new Run(buildCourse([["          "]]))
    expect(run.progress).toBe(0)
    playUntil(run, 400)
    expect(run.progress).toBeCloseTo(400 / (10 * CELL + FIELD.width), 1)
    playUntil(run, Infinity)
    expect(run.outcome).toBe("finished")
    expect(run.progress).toBe(1)
  })
})

describe("buildCourse", () => {
  it("stacks the lines of a section from the floor up and puts the goal one screen after the end", () => {
    const { obstacles, goalX } = buildCourse([[" v", "=#"], ["^"]])
    expect(obstacles).toEqual([
      { x: FIELD.width, y: FIELD.height - CELL, width: CELL, height: CELL / 2, type: "platform" },
      { x: FIELD.width + CELL, y: FIELD.height - 2 * CELL, width: CELL, height: CELL, type: "spike-down" },
      { x: FIELD.width + CELL, y: FIELD.height - CELL, width: CELL, height: CELL, type: "platform" },
      { x: FIELD.width + 2 * CELL, y: FIELD.height - CELL, width: CELL, height: CELL, type: "spike-up" },
    ])
    expect(goalX).toBe(2 * FIELD.width + 3 * CELL)
  })
})

describe("the level", () => {
  it.each(SECTIONS.map((section, index) => [index, section] as const))(
    "section %i can be finished with fair jumps",
    (_, section) => {
      const { solvable, windows } = analyse(buildCourse([section]))
      expect(solvable).toBe(true)
      expect(Math.min(...windows)).toBeGreaterThanOrEqual(FAIR_WINDOW)
    }
  )

  it("can be finished as a whole with fair jumps", () => {
    const { solvable, windows } = analyse(buildCourse(SECTIONS))
    expect(solvable).toBe(true)
    expect(windows.length).toBeGreaterThan(50)
    expect(Math.min(...windows)).toBeGreaterThanOrEqual(FAIR_WINDOW)
  })
})
