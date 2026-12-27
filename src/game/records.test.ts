import { beforeEach, describe, expect, it } from "vitest"

import { BestResult } from "@/game/records"

let now = new Date(2026, 11, 27, 10)
const clock = () => now

beforeEach(() => {
  localStorage.clear()
  now = new Date(2026, 11, 27, 10)
})

describe("BestResult", () => {
  it("starts without bests", () => {
    expect(new BestResult("test", "time", "lower", clock).bests).toEqual({ today: null, ever: null })
  })

  it("keeps the lowest time of today and of all time", () => {
    const record = new BestResult("test", "time", "lower", clock)
    record.submit(80)
    record.submit(95)
    expect(record.submit(72)).toEqual({ today: 72, ever: 72 })
  })

  it("keeps the highest progress", () => {
    const record = new BestResult("test", "percent", "higher", clock)
    record.submit(40)
    expect(record.submit(12)).toEqual({ today: 40, ever: 40 })
  })

  it("starts today's best anew on the next day and keeps the all-time best", () => {
    const record = new BestResult("test", "time", "lower", clock)
    record.submit(60)
    now = new Date(2026, 11, 28, 0, 1)
    expect(record.bests).toEqual({ today: null, ever: 60 })
    expect(record.submit(75)).toEqual({ today: 75, ever: 60 })
  })

  it("ignores broken stored values", () => {
    localStorage.setItem("dh:test:time-today", "{not json")
    localStorage.setItem("dh:test:time-ever", "abc")
    expect(new BestResult("test", "time", "lower", clock).bests).toEqual({ today: null, ever: null })
  })
})
