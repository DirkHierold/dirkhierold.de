import { createBrowserRouter } from "react-router"

import { apps } from "@/apps"
import { About } from "@/routes/about"
import { Home } from "@/routes/home"
import { NotFound } from "@/routes/not-found"
import { AppLoading, Root } from "@/routes/root"
import { SiteLayout } from "@/routes/site-layout"

export const router = createBrowserRouter([
  {
    Component: Root,
    HydrateFallback: AppLoading,
    children: [
      {
        Component: SiteLayout,
        children: [
          { index: true, Component: Home },
          { path: "about", Component: About },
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
