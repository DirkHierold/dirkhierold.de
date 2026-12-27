import { storageKey } from "@/lib/storage"

/** Whether a higher result is better (progress) or a lower one (time). */
export type Better = "higher" | "lower"
export type Bests = { today: number | null; ever: number | null }

/** The device's calendar day, e.g. 2026-12-27: today's best starts anew at local midnight. */
function dayOf(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** One best result of a game, of today and of all time, kept in localStorage. */
export class BestResult {
  private todayKey: string
  private everKey: string
  private better: Better
  private now: () => Date

  constructor(scope: string, name: string, better: Better, now: () => Date = () => new Date()) {
    this.todayKey = storageKey(scope, `${name}-today`)
    this.everKey = storageKey(scope, `${name}-ever`)
    this.better = better
    this.now = now
  }

  get bests(): Bests {
    return { today: this.today(), ever: readNumber(localStorage.getItem(this.everKey)) }
  }

  /** Stores a result where it beats today's or the all-time best; returns the bests after it. */
  submit(value: number): Bests {
    const { today, ever } = this.bests
    if (today === null || this.beats(value, today)) {
      localStorage.setItem(this.todayKey, JSON.stringify({ day: dayOf(this.now()), value }))
    }
    if (ever === null || this.beats(value, ever)) localStorage.setItem(this.everKey, String(value))
    return this.bests
  }

  /** True if `value` beats `best` (an equal result does not). */
  beats(value: number, best: number | null): boolean {
    if (best === null) return true
    return this.better === "higher" ? value > best : value < best
  }

  private today(): number | null {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(this.todayKey) ?? "null")
      if (typeof stored !== "object" || stored === null || !("day" in stored) || !("value" in stored)) return null
      return stored.day === dayOf(this.now()) ? readNumber(String(stored.value)) : null
    } catch {
      return null
    }
  }
}

function readNumber(text: string | null): number | null {
  const value = Number(text ?? undefined)
  return text !== null && Number.isFinite(value) ? value : null
}
