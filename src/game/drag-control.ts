import type { Vector2 } from "@/game/math"

/** Relative dragging: the player follows the finger or mouse from wherever the drag starts. */
export class DragControl {
  private surface: HTMLElement
  private pointerId: number | null = null
  private last: Vector2 = { x: 0, y: 0 }
  private moved: Vector2 = { x: 0, y: 0 }

  constructor(surface: HTMLElement) {
    this.surface = surface
    surface.addEventListener("pointerdown", this.onDown)
    window.addEventListener("pointermove", this.onMove)
    window.addEventListener("pointerup", this.onUp)
    window.addEventListener("pointercancel", this.onUp)
  }

  /** The distance dragged since the last call: one game unit per CSS pixel. */
  takeMovement(): Vector2 {
    const moved = this.moved
    this.moved = { x: 0, y: 0 }
    return moved
  }

  /** Ends the current drag; the player has to touch again. */
  release(): void {
    this.pointerId = null
    this.moved = { x: 0, y: 0 }
  }

  dispose(): void {
    this.surface.removeEventListener("pointerdown", this.onDown)
    window.removeEventListener("pointermove", this.onMove)
    window.removeEventListener("pointerup", this.onUp)
    window.removeEventListener("pointercancel", this.onUp)
  }

  private onDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) return
    this.pointerId = event.pointerId
    this.last = { x: event.clientX, y: event.clientY }
  }

  private onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.pointerId) return
    this.moved.x += event.clientX - this.last.x
    this.moved.y += event.clientY - this.last.y
    this.last = { x: event.clientX, y: event.clientY }
  }

  private onUp = (event: PointerEvent): void => {
    if (event.pointerId === this.pointerId) this.pointerId = null
  }
}
