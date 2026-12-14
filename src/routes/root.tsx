import { LoaderCircle } from "lucide-react"
import { Outlet, ScrollRestoration } from "react-router"

import { useThemeColorMeta } from "@/hooks/use-theme-color-meta"
import { t } from "@/lib/messages"

/** Top-level route: site-wide effects that apply to the site pages and every app. */
export function Root() {
  useThemeColorMeta()
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

/** Shown while a lazily loaded app is fetched on the first page load (e.g. a deep link to /marbly). */
export function AppLoading() {
  return (
    <div className="flex h-dvh items-center justify-center">
      <LoaderCircle className="size-8 animate-spin text-muted-foreground" aria-label={t("loading")} />
    </div>
  )
}
