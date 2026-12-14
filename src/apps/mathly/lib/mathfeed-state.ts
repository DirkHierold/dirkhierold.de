import { t } from "@/apps/mathly/lib/i18n"
import { awardBadges, badgeById } from "@/apps/mathly/engine/badges.js"
import { TASK_TYPES } from "@/apps/mathly/engine/math-engine.js"
import { createRewards, normalizeRewards } from "@/apps/mathly/engine/rewards.js"
import { normalizeSkills } from "@/apps/mathly/engine/skills.js"
import type { createSession } from "@/apps/mathly/engine/session.js"
import {
  createDailyStats,
  normalizeDailyStats,
  pruneDailyStats,
} from "@/apps/mathly/engine/stats-data.js"
import { storageKey } from "@/lib/storage"

export const STORAGE_KEY = storageKey("mathly", "state-v6")
export const TYPE_KEYS = Object.keys(TASK_TYPES)

export type Session = ReturnType<typeof createSession>
export type MathFeedState = ReturnType<typeof createState>

export function berlinDateKey(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

export function createState() {
  return {
    version: 6,
    skills: normalizeSkills({}, TYPE_KEYS) as ReturnType<typeof normalizeSkills>,
    rewards: createRewards() as ReturnType<typeof createRewards>,
    session: null as Session | null,
    daily: {} as Record<string, ReturnType<typeof createDailyStats>>,
  }
}

const validSession = (value: Session | null, today: string): Session | null => {
  if (!value || typeof value !== "object") return null
  const known = (type: string) => TYPE_KEYS.includes(type)
  const ok =
    value.date === today &&
    (value.focus === null || known(value.focus)) &&
    Number.isInteger(value.index) &&
    value.index >= 0 &&
    Array.isArray(value.results) &&
    Array.isArray(value.recentTypes) &&
    !!value.levelBefore &&
    value.recentTypes.every(known) &&
    value.results.every((entry: { type: string }) => known(entry.type))
  return ok ? value : null
}

export function loadState(): MathFeedState {
  const today = berlinDateKey()
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return createState()
  const state = JSON.parse(raw)
  if (state.version !== 6 || !state.skills || !state.daily) {
    throw new Error(t("errStorageFormat"))
  }
  const countedTime = Number.isFinite(state.rewards?.totalSeconds)
  state.skills = normalizeSkills(state.skills, TYPE_KEYS)
  state.rewards = normalizeRewards(state.rewards)
  state.session = validSession(state.session, today)
  state.daily = normalizeDailyStats(state.daily, TYPE_KEYS)
  pruneDailyStats(state.daily, today)
  // Saves from before the lifetime timer start it with the days still kept; badges reachable from saved data are awarded right away.
  if (!countedTime) {
    state.rewards.totalSeconds = Object.values(
      state.daily as MathFeedState["daily"]
    ).reduce((sum, stats) => sum + stats.seconds, 0)
  }
  // Badges that no longer exist (catalogue changes) must not leave an empty celebration behind.
  state.rewards.unseenBadges = state.rewards.unseenBadges.filter((id: string) => badgeById(id))
  awardBadges(state, today, { silent: true })
  return state
}

export function dailyFor(state: MathFeedState, key = berlinDateKey()) {
  return (state.daily[key] ||= createDailyStats(TYPE_KEYS))
}

export type DailyStats = ReturnType<typeof createDailyStats>

// Correct and answered steps of one day over all topics.
export function dailyTotals(daily: DailyStats) {
  return Object.values(daily.steps).reduce(
    (sum, steps) => ({
      correct: sum.correct + steps.correct,
      total: sum.total + steps.correct + steps.errors,
    }),
    { correct: 0, total: 0 }
  )
}
