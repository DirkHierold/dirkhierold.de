import { t } from "@/apps/mathly/lib/i18n"
import { awardBadges, badgeById } from "@/apps/mathly/engine/badges.js"
import { GRADE_TYPES, GRADES } from "@/apps/mathly/engine/math-engine.js"
import { createRewards, normalizeRewards } from "@/apps/mathly/engine/rewards.js"
import { normalizeSkills } from "@/apps/mathly/engine/skills.js"
import type { createSession } from "@/apps/mathly/engine/session.js"
import {
  createDailyStats,
  normalizeDailyStats,
  pruneDailyStats,
} from "@/apps/mathly/engine/stats-data.js"
import { storageKey } from "@/lib/storage"

export type Grade = 5 | 9

// Each grade keeps its own progress, so switching grades never loses anything; grade 9 keeps the original key.
export const stateKey = (grade: Grade) => storageKey("mathly", grade === 9 ? "state-v6" : `state-v6-grade${grade}`)
const GRADE_KEY = storageKey("mathly", "grade")

export const gradeTypes = (grade: Grade): readonly string[] => GRADE_TYPES[grade]

// The grade picked once on this device; devices that practised before the choice existed stay in grade 9.
export function loadGrade(): Grade | null {
  const stored = Number(localStorage.getItem(GRADE_KEY))
  if ((GRADES as readonly number[]).includes(stored)) return stored as Grade
  return localStorage.getItem(stateKey(9)) ? 9 : null
}

export function saveGrade(grade: Grade) {
  localStorage.setItem(GRADE_KEY, String(grade))
}

// The topics of a saved state, in display order.
export const typesOf = (state: MathFeedState) => Object.keys(state.skills)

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

export function createState(grade: Grade) {
  return {
    version: 6,
    skills: normalizeSkills({}, gradeTypes(grade)) as ReturnType<typeof normalizeSkills>,
    rewards: createRewards() as ReturnType<typeof createRewards>,
    session: null as Session | null,
    daily: {} as Record<string, ReturnType<typeof createDailyStats>>,
  }
}

const validSession = (value: Session | null, today: string, types: readonly string[]): Session | null => {
  if (!value || typeof value !== "object") return null
  const known = (type: string) => types.includes(type)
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

export function loadState(grade: Grade): MathFeedState {
  const today = berlinDateKey()
  const types = gradeTypes(grade)
  const raw = localStorage.getItem(stateKey(grade))
  if (!raw) return createState(grade)
  const state = JSON.parse(raw)
  if (state.version !== 6 || !state.skills || !state.daily) {
    throw new Error(t("errStorageFormat"))
  }
  const countedTime = Number.isFinite(state.rewards?.totalSeconds)
  state.skills = normalizeSkills(state.skills, types)
  state.rewards = normalizeRewards(state.rewards)
  state.session = validSession(state.session, today, types)
  state.daily = normalizeDailyStats(state.daily, types)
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
  return (state.daily[key] ||= createDailyStats(typesOf(state)))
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
