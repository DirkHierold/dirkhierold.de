import { Outlet } from "react-router"

import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

/** Layout for the site pages (home, not found); apps render full-screen without it. */
export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  )
}
