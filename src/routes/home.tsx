import { Link } from "react-router"

import { apps, type AppEntry } from "@/apps"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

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

function AppTile({ app: { slug, title, description, thumbnail } }: { app: AppEntry }) {
  return (
    <Link to={`/${slug}`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full transition-colors hover:bg-muted/50">
        <CardHeader>
          <img src={thumbnail} alt="" className="mb-2 size-16 rounded-lg ring-1 ring-foreground/10" />
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  )
}
