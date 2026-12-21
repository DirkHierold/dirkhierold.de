import { Suspense, lazy, useState, type ReactNode } from "react"
import { TriangleAlert } from "lucide-react"
import "katex/dist/katex.min.css"
import "./mathly.css"

import { MathlyHeader } from "@/apps/mathly/components/mathly-header"
import { BottomNav, type View } from "@/apps/mathly/components/bottom-nav"
import { CelebrationContent } from "@/apps/mathly/components/celebration"
import { FeedView } from "@/apps/mathly/components/feed-view"
import { GradePicker } from "@/apps/mathly/components/grade-picker"
import { HomeView } from "@/apps/mathly/components/home-view"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useMathFeed } from "@/apps/mathly/hooks/use-mathfeed"
import { useDocumentMeta } from "@/hooks/use-document-meta"
import { t } from "@/apps/mathly/lib/i18n"
import { loadGrade, saveGrade, type Grade } from "@/apps/mathly/lib/mathfeed-state"
import { cn } from "@/lib/utils"

const BadgesView = lazy(() => import("@/apps/mathly/components/badges-view"))

function Shell({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn("app-surface", className)}>
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col pt-safe-top">
        {children}
      </div>
    </div>
  )
}

export default function MathlyApp() {
  useDocumentMeta({ title: t("appTitle"), description: t("description") })
  const [grade, setGrade] = useState<Grade | null>(loadGrade)
  const [picking, setPicking] = useState(false)

  if (!grade || picking) {
    return (
      <Shell>
        <GradePicker
          current={grade}
          onPick={(picked) => {
            saveGrade(picked)
            setGrade(picked)
            setPicking(false)
          }}
        />
      </Shell>
    )
  }
  // A new key gives the other grade its own feed, loaded from its own saved progress.
  return <GradeApp key={grade} grade={grade} onChangeGrade={() => setPicking(true)} />
}

function GradeApp({ grade, onChangeGrade }: { grade: Grade; onChangeGrade: () => void }) {
  const [view, setView] = useState<View>("home")
  const feed = useMathFeed(grade)

  if (feed.startupError) {
    return (
      <Shell>
        <div className="m-auto w-full p-4">
          <Alert variant="destructive">
            <TriangleAlert />
            <AlertTitle>{t("errStartTitle")}</AlertTitle>
            <AlertDescription>{feed.startupError}</AlertDescription>
          </Alert>
        </div>
      </Shell>
    )
  }

  // Badges not celebrated yet (e.g. left the run mid-queue, or reached when the run ended) come first,
  // one by one, with only "Weiter" to move on and no navigation, so nothing passes unseen.
  const unseenBadge = feed.mode === "idle" ? feed.state.rewards.unseenBadges[0] : undefined
  if (unseenBadge) {
    return (
      <Shell>
        <MathlyHeader daily={feed.daily} />
        <main className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div role="status" className="relative z-[110] grid min-h-0 place-items-center">
            <CelebrationContent key={unseenBadge} celebration={{ kind: "badge", id: unseenBadge }} />
          </div>
          <Button
            size="lg"
            onClick={feed.dismissBadge}
            className="h-12 w-full rounded-2xl text-base font-semibold short:h-10"
          >
            {t("runNext")}
          </Button>
        </main>
      </Shell>
    )
  }

  return (
    <Shell>
      {feed.appError && (
        <Alert variant="destructive" className="mx-4 mt-2 w-auto shrink-0">
          <TriangleAlert />
          <AlertTitle>{t("errNoticeTitle")}</AlertTitle>
          <AlertDescription>{feed.appError}</AlertDescription>
        </Alert>
      )}
      <main className="min-h-0 flex-1">
        {feed.mode === "run" ? (
          <FeedView feed={feed} />
        ) : view === "home" ? (
          <HomeView feed={feed} grade={grade} onChangeGrade={onChangeGrade} />
        ) : (
          <Suspense fallback={null}>
            <BadgesView feed={feed} />
          </Suspense>
        )}
      </main>
      {feed.mode === "idle" && <BottomNav view={view} onChange={setView} />}
    </Shell>
  )
}

