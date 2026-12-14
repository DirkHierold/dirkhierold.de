import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { Link } from "react-router"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type AppHeaderProps = {
  title: string
  /** Replaces the default back link + title, e.g. with a close button while a round is running. */
  start?: ReactNode
  center?: ReactNode
  end?: ReactNode
  className?: string
}

/**
 * The one header every app uses: one fixed-height, opaque bar (no blur, so iOS glass chrome stays crisp).
 * Back to home and title left, status exactly centred, actions and theme toggle right.
 */
export function AppHeader({ title, start, center, end, className }: AppHeaderProps) {
  return (
    <header
      className={cn(
        "grid h-11 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-background px-4 short:h-9",
        className
      )}
    >
      <div className="flex min-w-0 items-center gap-1">
        {start ?? (
          <>
            <Button variant="ghost" size="icon" asChild className="-ml-2 short:size-8">
              <Link to="/" aria-label="Zur Übersicht">
                <ArrowLeft />
              </Link>
            </Button>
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
