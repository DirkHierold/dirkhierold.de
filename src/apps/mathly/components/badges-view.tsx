import { badgeGroupsFor, badgesFor, badgeProgress } from "@/apps/mathly/engine/badges.js"
import { MathlyHeader } from "@/apps/mathly/components/mathly-header"
import type { UserMilestone } from "@/components/ui/milestone-badge"
import { MilestoneGrid } from "@/components/ui/milestone-grid"
import { type useMathFeed } from "@/apps/mathly/hooks/use-mathfeed"
import {
  BADGE_ICONS,
  badgeColor,
  badgeName,
  groupTitle,
  type Badge,
} from "@/apps/mathly/lib/badge-display"
import { t } from "@/apps/mathly/lib/i18n"
import { berlinDateKey } from "@/apps/mathly/lib/mathfeed-state"

type Feed = ReturnType<typeof useMathFeed>

// One scrollable page of badge groups: earned badges are coloured, open ones grey with their progress ring.
export default function BadgesView({ feed }: { feed: Feed }) {
  const { state } = feed
  const today = berlinDateKey()

  const toMilestone = (badge: Badge, title: string): UserMilestone => {
    const name = badgeName(badge)
    const achievedAt = state.rewards.badges[badge.id] ?? null
    const progress = Math.round(badgeProgress(badge, state, today) * 100)
    return {
      id: badge.id,
      name,
      icon: BADGE_ICONS[badge.metric],
      color: badgeColor(badge),
      progress,
      achievedAt,
      label: t(achievedAt ? "badgeEarnedLabel" : "badgeLockedLabel", {
        group: title,
        name,
        progress,
      }),
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <MathlyHeader daily={feed.daily} title={t("navBadges")} />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-4">
        {badgeGroupsFor(state).map((group) => {
          const title = groupTitle(group)
          return (
            <section key={group.id} className="mb-5 last:mb-0">
              <h2 className="mb-2 text-sm font-medium text-muted-foreground">{title}</h2>
              <MilestoneGrid
                aria-label={title}
                className="short:grid-cols-6"
                milestones={badgesFor(state).filter((badge) => badge.group === group.id).map(
                  (badge) => toMilestone(badge, title)
                )}
              />
            </section>
          )
        })}
      </div>
    </div>
  )
}
