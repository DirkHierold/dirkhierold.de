import { Link, useLocation } from "react-router"

import { AppHeader } from "@/components/app-header"

/** The shared AppHeader for the site pages, always visible: plain site name on the home page, back link elsewhere. */
export function SiteHeader() {
  const isHome = useLocation().pathname === "/"
  return (
    <div className="sticky top-0 z-10 bg-background pt-safe-top">
      <AppHeader
        title="Dirk Hierold"
        start={
          isHome ? (
            <Link to="/" onClick={() => window.scrollTo(0, 0)} className="truncate text-lg font-semibold">
              Dirk Hierold
            </Link>
          ) : undefined
        }
        className="mx-auto w-full max-w-5xl"
      />
    </div>
  )
}
