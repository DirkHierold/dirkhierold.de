import type { Vector2 } from "@/game/math"
import { gamePalette, onThemeChange } from "@/game/palette"

type Size = { width: number; height: number }

/**
 * The canvas a game draws on, in game units: either a fixed size that is scaled to fit the canvas'
 * parent element, or ("fill") the parent's own size in CSS pixels. Sharp on high-density screens.
 */
export class Field {
  readonly ctx: CanvasRenderingContext2D
  /** The element around the canvas; the whole area reacts to taps, not only the canvas. */
  readonly surface: HTMLElement
  width = 0
  height = 0
  private canvas: HTMLCanvasElement
  private size: Size | "fill"
  private scale = 1
  private onResize: () => void
  private observer: ResizeObserver
  private stopThemeListener: () => void
  private shakeTime = 0
  private shakeIntensity = 0

  /** `onResize` also runs when the theme changes: redraw there. */
  constructor(canvas: HTMLCanvasElement, size: Size | "fill", onResize: () => void) {
    const context = canvas.getContext("2d")
    if (!context || !canvas.parentElement) throw new Error("The canvas needs a 2D context and a parent element")
    this.ctx = context
    this.canvas = canvas
    this.surface = canvas.parentElement
    this.size = size
    this.onResize = onResize
    this.fit()
    this.observer = new ResizeObserver(() => {
      if (this.fit()) this.onResize()
    })
    this.observer.observe(this.surface)
    // Redraw in the new colours, also while the game is not running.
    this.stopThemeListener = onThemeChange(onResize)
  }

  /** Clears the canvas in the theme's background and sets up the transform; draw in game units afterwards. */
  begin(deltaTime = 0): void {
    const { ctx, canvas, width, height } = this
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.fillStyle = gamePalette().background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
    if (this.shakeTime > 0) {
      this.shakeTime -= deltaTime
      const offset = () => (Math.random() * 2 - 1) * this.shakeIntensity
      ctx.translate(offset() * width, offset() * height)
    }
  }

  /** Shakes the picture; the intensity is a fraction of the field size. */
  shake(seconds: number, intensity: number): void {
    this.shakeTime = seconds
    this.shakeIntensity = intensity
  }

  /** Converts a pointer position on the page to game units. */
  toField(event: PointerEvent): Vector2 {
    const box = this.canvas.getBoundingClientRect()
    // clientLeft/clientTop skip the frame.
    const left = box.left + this.canvas.clientLeft
    const top = box.top + this.canvas.clientTop
    return { x: (event.clientX - left) / this.scale, y: (event.clientY - top) / this.scale }
  }

  dispose(): void {
    this.observer.disconnect()
    this.stopThemeListener()
  }

  /** Returns false while the parent has no size (not laid out yet). */
  private fit(): boolean {
    // Room inside the surface's padding and the canvas' frame.
    const surface = getComputedStyle(this.surface)
    const frame = getComputedStyle(this.canvas)
    const insets = (...values: string[]) => values.reduce((sum, value) => sum + (parseFloat(value) || 0), 0)
    const clientWidth =
      this.surface.clientWidth -
      insets(surface.paddingLeft, surface.paddingRight, frame.borderLeftWidth, frame.borderRightWidth)
    const clientHeight =
      this.surface.clientHeight -
      insets(surface.paddingTop, surface.paddingBottom, frame.borderTopWidth, frame.borderBottomWidth)
    if (clientWidth <= 0 || clientHeight <= 0) {
      // Keep the transform valid until the first layout.
      if (this.width === 0) Object.assign(this, this.size === "fill" ? { width: 1, height: 1 } : this.size)
      return false
    }
    const { width, height } = this.size === "fill" ? { width: clientWidth, height: clientHeight } : this.size
    this.width = width
    this.height = height
    this.scale = Math.min(clientWidth / width, clientHeight / height)
    const pixelRatio = window.devicePixelRatio || 1
    this.canvas.style.width = `${width * this.scale}px`
    this.canvas.style.height = `${height * this.scale}px`
    this.canvas.width = Math.round(width * this.scale * pixelRatio)
    this.canvas.height = Math.round(height * this.scale * pixelRatio)
    return true
  }
}
