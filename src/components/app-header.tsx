import type { ReactNode } from "react"
import { ArrowLeft } from "lucide-react"
import { Link } from "react-router"

import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"

type AppHeaderProps = {
  title: string
  center?: ReactNode
  end?: ReactNode
}

/** The one header every app uses: back to home and title left, status centred, actions and theme toggle right. */
export function AppHeader({ title, center, end }: AppHeaderProps) {
  return (
    <header className="grid h-11 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 bg-background px-4">
      <div className="flex min-w-0 items-center gap-1">
        <Button variant="ghost" size="icon" asChild className="-ml-2">
          <Link to="/" aria-label="Zur Übersicht">
            <ArrowLeft />
          </Link>
        </Button>
        <span className="truncate text-lg font-semibold">{title}</span>
      </div>
      <div className="flex items-center">{center}</div>
      <div className="flex items-center justify-end gap-2">
        {end}
        <ThemeToggle />
      </div>
    </header>
  )
}
