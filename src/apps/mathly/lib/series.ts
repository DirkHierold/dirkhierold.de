import { t, type MessageKey } from "@/apps/mathly/lib/i18n"
import { GRADE_TYPES, GRADES } from "@/apps/mathly/engine/math-engine.js"

// Each topic keeps one colour on every screen (progress chart, legend, seven-day bars): its place within its grade.
export const topicColor = (type: string) => {
  const types = GRADES.map((grade) => GRADE_TYPES[grade]).find((list) => list.includes(type)) ?? []
  return `var(--series-${(types.indexOf(type) % 5) + 1})`
}

export const topicName = (type: string) =>
  t(`type${type[0].toUpperCase()}${type.slice(1)}` as MessageKey)
