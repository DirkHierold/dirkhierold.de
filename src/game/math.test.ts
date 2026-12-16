import { describe, expect, it } from "vitest"

import { circleHitsRect, moveBouncing, rectsOverlap } from "@/game/math"

const box = { x: 100, y: 100, width: 50, height: 50 }

describe("rectsOverlap", () => {
  it("counts a shared area, but not touching edges", () => {
    expect(rectsOverlap(box, { ...box, x: 149 })).toBe(true)
    expect(rectsOverlap(box, { ...box, x: 150 })).toBe(false)
  })
})

describe("circleHitsRect", () => {
  it("hits at the side but passes the corner", () => {
    expect(circleHitsRect({ x: 170, y: 125, size: 50 }, box)).toBe(true)
    expect(circleHitsRect({ x: 170, y: 170, size: 50 }, box)).toBe(false)
  })
})

describe("moveBouncing", () => {
  it("turns around at the edge without losing speed", () => {
    const ball = { x: 30, y: 100, size: 50, vx: -100, vy: 20 }
    moveBouncing(ball, { x: 0, y: 0, width: 600, height: 800 }, 0.1)
    expect(ball).toMatchObject({ x: 25, y: 102, vx: 100, vy: 20 })
  })
})
