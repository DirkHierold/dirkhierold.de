type PlayOptions = { volume?: number; rate?: number; loop?: boolean }

/** A playing sound; stop() may be called at any time, even before the file has loaded. */
export type Voice = { stop: () => void }

/** Plays music and effects through Web Audio (iOS ignores the volume of <audio> elements). */
export class Sound {
  private context: AudioContext | null = null
  private buffers = new Map<string, Promise<AudioBuffer>>()
  private paused = false

  /** Call from a tap or key handler: browsers only start audio after a user gesture. */
  unlock(urls: readonly string[] = []): void {
    if (!this.context) {
      this.context = new AudioContext()
      document.addEventListener("visibilitychange", this.applyState)
    }
    this.applyState()
    for (const url of urls) void this.load(this.context, url).catch(() => undefined)
  }

  play(url: string, { volume = 1, rate = 1, loop = false }: PlayOptions = {}): Voice {
    const context = this.context
    let source: AudioBufferSourceNode | null = null
    let stopped = false
    if (context) {
      this.load(context, url)
        .then((buffer) => {
          if (stopped || context !== this.context) return
          source = context.createBufferSource()
          source.buffer = buffer
          source.loop = loop
          source.playbackRate.value = rate
          const gain = context.createGain()
          gain.gain.value = volume
          source.connect(gain).connect(context.destination)
          source.start()
        })
        .catch((error: unknown) => console.warn(`Could not play ${url}:`, error))
    }
    return {
      stop: () => {
        stopped = true
        source?.stop()
      },
    }
  }

  /** Pauses or continues everything that is playing. */
  setPaused(paused: boolean): void {
    this.paused = paused
    this.applyState()
  }

  dispose(): void {
    document.removeEventListener("visibilitychange", this.applyState)
    void this.context?.close()
    this.context = null
    this.buffers.clear()
  }

  private applyState = (): void => {
    if (!this.context) return
    const change = this.paused || document.hidden ? this.context.suspend() : this.context.resume()
    // A context that is closed meanwhile rejects; nothing left to do then.
    change.catch(() => undefined)
  }

  private load(context: AudioContext, url: string): Promise<AudioBuffer> {
    let buffer = this.buffers.get(url)
    if (!buffer) {
      buffer = fetch(url)
        .then((response) => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          return response.arrayBuffer()
        })
        .then((data) => context.decodeAudioData(data))
      // A failed download may be tried again later.
      buffer.catch(() => this.buffers.delete(url))
      this.buffers.set(url, buffer)
    }
    return buffer
  }
}
