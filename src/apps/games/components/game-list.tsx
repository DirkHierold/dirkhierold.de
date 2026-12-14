import { Link } from "react-router"

import { games } from "@/apps/games/games"
import { AppHeader } from "@/components/app-header"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

/** Overview of all games as thumbnail cards. */
export function GameList() {
  return (
    <div className="min-h-dvh bg-background pt-safe-top">
      <AppHeader title="Games" className="sticky top-0 z-10" />
      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-4 p-4 pb-safe-bottom sm:grid-cols-2 lg:grid-cols-3">
        {games.map((game) => (
          <Link
            key={game.id}
            to={`/games/${game.id}`}
            className="rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card className="h-full gap-0 overflow-hidden pt-0 transition-colors hover:bg-muted/50">
              <img
                src={game.thumbnail}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-cover"
              />
              <CardHeader className="pt-4">
                <CardTitle>{game.title}</CardTitle>
                <CardDescription>{game.description}</CardDescription>
              </CardHeader>
            </Card>
          </Link>
        ))}
      </main>
    </div>
  )
}
