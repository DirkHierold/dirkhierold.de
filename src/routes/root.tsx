import { LoaderCircle } from "lucide-react"
import { Outlet, ScrollRestoration, useNavigation, type Location } from "react-router"

import { useThemeColorMeta } from "@/hooks/use-theme-color-meta"
import { t } from "@/lib/messages"

/**
 * The home page keeps one scroll position however it is reached, so the back arrow of an app
 * (a normal link) returns to the app's tile. Every other page starts at the top.
 */
const scrollKey = ({ pathname, key }: Location) => (pathname === "/" ? pathname : key)

/** Top-level route: site-wide effects that apply to the site pages and every app. */
export function Root() {
  useThemeColorMeta()
  return (
    <>
      <NavigationProgress />
      <Outlet />
      <ScrollRestoration getKey={scrollKey} />
    </>
  )
}

/**
 * A thin bar at the top while a page is loading, e.g. the code of a lazily loaded app after a tap
 * on its tile. Without it the old page would stand still until the new one is ready.
 */
function NavigationProgress() {
  const { state } = useNavigation()
  if (state !== "loading") return null
  return (
    <div
      role="progressbar"
      aria-label={t("loading")}
      className="animate-progress-in fixed inset-x-0 top-[env(safe-area-inset-top)] z-50 h-0.5 overflow-hidden bg-primary/20"
    >
      <div className="animate-progress h-full w-2/5 bg-primary" />
    </div>
  )
}

/** Shown while a lazily loaded app is fetched on the first page load (e.g. a deep link to /balancly). */
export function AppLoading() {
  return (
    <div className="flex h-dvh items-center justify-center">
      <LoaderCircle className="size-8 animate-spin text-muted-foreground" aria-label={t("loading")} />
    </div>
  )
}
