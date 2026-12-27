import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { Link } from "react-router"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { t } from "@/lib/messages"

type AppHeaderProps = {
  title: string
  /** Where the back arrow leads: a path (default "/", the site's home) or a handler, e.g. to save first. */
  back?: string | (() => void)
  /** Replaces the default back link + title, e.g. with a close button while a round is running. */
  start?: ReactNode
  center?: ReactNode
  end?: ReactNode
  className?: string
}

/**
 * The one header every app uses: one fixed-height, opaque bar (no blur, so iOS glass chrome stays crisp).
 * Back to home and title left, status exactly centred, actions and theme toggle right. When the bar is too
 * narrow for that, the title truncates down to the back arrow and the status moves off centre, but nothing
 * overlaps: the actions always keep their full width.
 */
export function AppHeader({ title, back = "/", start, center, end, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "grid h-11 shrink-0 grid-cols-[minmax(2.25rem,1fr)_auto_minmax(max-content,1fr)] items-center gap-2 bg-background px-4 short:h-9",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        {start ?? (
          <>
            {typeof back === "string" ? (
              <Button variant="ghost" size="icon" asChild className="-ml-2 short:size-8">
                <Link to={back} aria-label={back === "/" ? t("toHome") : t("back")}>
                  <ArrowLeft />
                </Link>
              </Button>
            ) : (
              <Button variant="ghost" size="icon" onClick={back} aria-label={t("back")} className="-ml-2 short:size-8">
                <ArrowLeft />
              </Button>
            )}
            <span className="truncate text-lg font-semibold">{title}</span>
          </>
        )}
      </div>
      <div className="flex items-center">{center}</div>
      <div className="flex items-center justify-end gap-2">
        {end}
        <ThemeToggle />
      </div>
    </header>
  )
}
