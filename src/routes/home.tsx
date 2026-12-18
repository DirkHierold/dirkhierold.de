import { LoaderCircle } from "lucide-react"
import { NavLink } from "react-router"

import { apps, type AppEntry } from "@/apps"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { t } from "@/lib/messages"
import { cn } from "@/lib/utils"

export function Home() {
  return (
    <>
      <h1 className="sr-only">Dirk Hierold</h1>
      <img
        src="/dirk-avatar.jpg"
        alt=""
        className="mx-auto my-8 size-32 rounded-full object-cover sm:size-40"
      />
      <div className="grid grid-cols-1 gap-4 pb-4 sm:grid-cols-2 lg:grid-cols-3">
        {apps.map((app) => (
          <AppTile key={app.slug} app={app} />
        ))}
      </div>
    </>
  )
}

/** A tile per app. While the app's code loads after a tap, the tile shows a spinner. */
function AppTile({ app: { slug, title, description, thumbnail } }: { app: AppEntry }) {
  return (
    <NavLink to={`/${slug}`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      {({ isPending }) => (
        <Card
          aria-busy={isPending}
          className={cn(
            "relative h-full transition-[background-color,scale] hover:bg-muted/50 active:scale-[0.98]",
            isPending && "scale-[0.98] bg-muted/50",
          )}
        >
          {isPending && (
            <LoaderCircle
              className="absolute top-4 right-4 size-5 animate-spin text-muted-foreground"
              aria-label={t("loading")}
            />
          )}
          <CardHeader>
            <img src={thumbnail} alt="" className="mb-2 size-16 rounded-lg ring-1 ring-foreground/10" />
            <CardTitle className="text-lg font-semibold">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
        </Card>
      )}
    </NavLink>
  )
}
