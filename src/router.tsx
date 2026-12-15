import { createBrowserRouter } from "react-router"

import { apps } from "@/apps"
import { rememberPage, restoreLastPage } from "@/lib/last-page"
import { Home } from "@/routes/home"
import { NotFound } from "@/routes/not-found"
import { AppLoading, Root } from "@/routes/root"
import { SiteLayout } from "@/routes/site-layout"

restoreLastPage(apps.map((app) => app.slug))

export const router = createBrowserRouter([
  {
    Component: Root,
    HydrateFallback: AppLoading,
    children: [
      {
        Component: SiteLayout,
        children: [
          { index: true, Component: Home },
          { path: "*", Component: NotFound },
        ],
      },
      // Each app is code-split and only downloaded when its route is opened.
      // The trailing /* lets an app define its own nested routes.
      ...apps.map((app) => ({
        path: `${app.slug}/*`,
        lazy: async () => ({ Component: (await app.load()).default }),
      })),
    ],
  },
])

rememberPage(location.pathname)
router.subscribe(({ location, navigation }) => {
  if (navigation.state === "idle") rememberPage(location.pathname)
})
