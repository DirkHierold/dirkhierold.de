import type { AriaRole, ReactNode } from "react"
import { CircleCheck, Timer, type LucideIcon } from "lucide-react"

import { formatDuration } from "@/apps/mathly/engine/format.js"
import { AppHeader } from "@/components/app-header"
import { t } from "@/apps/mathly/lib/i18n"
import { dailyTotals, type DailyStats as Daily } from "@/apps/mathly/lib/mathfeed-state"
import { cn } from "@/lib/utils"

// Mathly's variant of the shared AppHeader: today's answers and practice time always sit in the centre.
export function MathlyHeader({
  title = t("appName"),
  start,
  end,
  daily,
  className,
}: {
  title?: string
  start?: ReactNode
  end?: ReactNode
  daily: Daily
  className?: string
}) {
  return <AppHeader title={title} start={start} center={<DailyStats daily={daily} />} end={end} className={className} />
}

// Today's correct/answered count and practice time.
export function DailyStats({ daily }: { daily: Daily }) {
  const { correct, total } = dailyTotals(daily)
  const time = formatDuration(daily.seconds)
  return (
    <div className="flex items-center gap-2">
      <HeaderStat
        icon={CircleCheck}
        value={`${correct}/${total}`}
        label={t("homeTodayStats", { time, correct, total })}
      />
      <HeaderStat role="timer" icon={Timer} value={time} label={t("timerLabel", { time })} />
    </div>
  )
}

// A small icon + number in the header (practice time, answers, streak); same look and place on every screen.
export function HeaderStat({
  icon: Icon,
  value,
  label,
  className,
  role,
}: {
  icon: LucideIcon
  value: ReactNode
  label: string
  className?: string
  role?: AriaRole
}) {
  return (
    <span
      role={role}
      aria-label={label}
      className={cn(
        "flex h-9 shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums text-muted-foreground",
        className
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {value}
    </span>
  )
}
