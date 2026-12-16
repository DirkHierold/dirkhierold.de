import type { Vector2 } from "@/game/math"

export type Direction = "left" | "right" | "up" | "down"

/** A level on a grid of square cells; cells are counted from the top left, row by row. */
export type Level = {
  columns: number
  rows: number
  /** Start of the player and place of the last target, which appears once all others are collected. */
  home: number
  targets: readonly number[]
  blocks: readonly number[]
  enemies: readonly (readonly [cell: number, direction: Direction])[]
}

export const FIELD = { width: 1280, height: 1792 }

export const LEVELS: readonly Level[] = [
  {
    columns: 3,
    rows: 3,
    home: 6,
    targets: [0],
    blocks: [1, 2, 7, 8],
    enemies: [[4, "right"]],
  },
  {
    columns: 5,
    rows: 7,
    home: 30,
    targets: [4],
    blocks: [1, 3, 8, 13, 16, 18, 21, 26, 31, 33],
    enemies: [[10, "right"], [22, "down"], [22, "right"]],
  },
  {
    columns: 11,
    rows: 11,
    home: 60,
    targets: [0, 10, 24, 30, 90, 96, 110, 120],
    blocks: [
      2, 4, 5, 6, 8, 22, 26, 27, 28, 32, 44, 46, 48, 50, 52, 54, 55, 57, 63, 65, 66, 68, 70, 72, 74, 76, 88, 92, 93,
      94, 98, 112, 114, 115, 116, 118,
    ],
    enemies: [
      [12, "right"], [20, "down"], [100, "up"], [108, "left"], [36, "right"], [40, "down"], [80, "up"], [84, "left"],
    ],
  },
  {
    columns: 11,
    rows: 11,
    home: 60,
    targets: [12, 20, 100, 108],
    blocks: [4, 6, 26, 28, 37, 39, 44, 46, 47, 51, 52, 54, 66, 68, 69, 73, 74, 76, 81, 83, 92, 94, 114, 116],
    enemies: [
      [0, "right"], [3, "down"], [33, "up"], [36, "left"], [7, "right"], [10, "down"], [40, "up"], [43, "left"],
      [77, "right"], [80, "down"], [110, "up"], [113, "left"], [84, "right"], [87, "down"], [117, "up"],
      [120, "left"], [65, "left"], [115, "up"],
    ],
  },
]

/** Edge length of a cell and position of the grid, centered in the field. */
export function gridOf({ columns, rows }: Level) {
  const cell = Math.min(FIELD.width / columns, FIELD.height / rows)
  const width = cell * columns
  const height = cell * rows
  return { cell, x: (FIELD.width - width) / 2, y: (FIELD.height - height) / 2, width, height }
}

/** The center of a cell in field coordinates. */
export function centerOf(level: Level, index: number): Vector2 {
  const { cell, x, y } = gridOf(level)
  return { x: x + ((index % level.columns) + 0.5) * cell, y: y + (Math.floor(index / level.columns) + 0.5) * cell }
}
