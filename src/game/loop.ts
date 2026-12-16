/** Frame time cap (seconds) so a backgrounded tab does not catch up in one jump. */
const MAX_FRAME_TIME = 0.1

/** Calls `onFrame` with the elapsed seconds on every animation frame until it is stopped. */
export class GameLoop {
  private onFrame: (deltaTime: number) => void
  private frameId = 0
  private lastTime: number | null = null

  constructor(onFrame: (deltaTime: number) => void) {
    this.onFrame = onFrame
  }

  start(): void {
    this.stop()
    this.frameId = requestAnimationFrame(this.frame)
  }

  stop(): void {
    cancelAnimationFrame(this.frameId)
    this.lastTime = null
  }

  private frame = (time: number): void => {
    // Schedule first, so onFrame may stop the loop.
    this.frameId = requestAnimationFrame(this.frame)
    const deltaTime = Math.min((time - (this.lastTime ?? time)) / 1000, MAX_FRAME_TIME)
    this.lastTime = time
    this.onFrame(deltaTime)
  }
}
