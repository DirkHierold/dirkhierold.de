import { Link, NavLink } from "react-router"

import { GithubIcon } from "@/components/github-icon"
import { ThemeToggle } from "@/components/theme-toggle"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const NAV = [
  { to: "/", label: "Apps" },
  { to: "/about", label: "About" },
] as const

export function SiteHeader() {
  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 px-4 pt-safe-top">
      <Link to="/" className="text-lg font-semibold whitespace-nowrap">
        Dirk Hierold
      </Link>
      <nav className="flex items-center gap-1">
        {NAV.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              cn(
                "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                isActive && "text-foreground"
              )
            }
          >
            {label}
          </NavLink>
        ))}
        <Button variant="ghost" size="icon" asChild className="hidden sm:inline-flex">
          <a href="https://github.com/DirkHierold" aria-label="GitHub" target="_blank" rel="noreferrer">
            <GithubIcon />
          </a>
        </Button>
        <ThemeToggle />
      </nav>
    </header>
  )
}
