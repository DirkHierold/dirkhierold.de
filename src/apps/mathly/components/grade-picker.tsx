import { Check } from "lucide-react"

import { GRADES } from "@/apps/mathly/engine/math-engine.js"
import { AppHeader } from "@/components/app-header"
import { gradeTypes, type Grade } from "@/apps/mathly/lib/mathfeed-state"
import { t } from "@/apps/mathly/lib/i18n"
import { topicName } from "@/apps/mathly/lib/series"
import { cn } from "@/lib/utils"

// Asked once per device; later the grade button in the header opens it again. Each grade keeps its own progress.
export function GradePicker({
  current,
  onPick,
}: {
  current: Grade | null
  onPick: (grade: Grade) => void
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <AppHeader title={t("appName")} back={current ? () => onPick(current) : "/"} />
      <main className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="mb-2 text-center">
          <h1 className="text-xl font-semibold">{t("gradeQuestion")}</h1>
          <p className="mx-auto mt-1 max-w-72 text-sm text-muted-foreground">{t("gradeHint")}</p>
        </header>
        {GRADES.map((grade) => (
          <button
            key={grade}
            type="button"
            onClick={() => onPick(grade)}
            aria-current={grade === current ? "true" : undefined}
            className={cn(
              "relative rounded-2xl border bg-card p-4 text-left outline-none transition-transform active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring",
              grade === current && "border-primary"
            )}
          >
            <span className="block text-lg font-semibold">{t("gradeName", { n: grade })}</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {gradeTypes(grade).map(topicName).join(" · ")}
            </span>
            {grade === current && (
              <Check className="absolute top-4 right-4 size-5 text-primary" aria-hidden="true" />
            )}
          </button>
        ))}
      </main>
    </div>
  )
}
