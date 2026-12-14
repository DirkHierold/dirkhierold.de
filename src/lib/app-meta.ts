import type { LucideIcon } from "lucide-react"

/** Describes an app for the home page. Every folder in src/apps/ exports one from meta.ts. */
export type AppMeta = {
  title: string
  description: string
  icon: LucideIcon
  /** Position on the home page, ascending. */
  order: number
}
