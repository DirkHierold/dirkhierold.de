import { ArrowUpRight, Calculator, Crown, Gamepad2, Mail, Music } from "lucide-react"
import { Link } from "react-router"

import { apps } from "@/apps"
import { GithubIcon } from "@/components/github-icon"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { AppMeta } from "@/lib/app-meta"

/**
 * Apps that still live on their own deployment. Remove an entry once the app
 * has moved into src/apps/.
 */
const EXTERNAL_APPS: (AppMeta & { href: string })[] = [
  { title: "Chess", description: "Master chess openings with spaced repetition", icon: Crown, order: 20, href: "https://chess.dirkhierold.de" },
  { title: "Games", description: "Collection of interactive browser games", icon: Gamepad2, order: 30, href: "https://games.dirkhierold.de" },
  { title: "Math", description: "Interactive mathematics learning platform", icon: Calculator, order: 40, href: "https://math.dirkhierold.de" },
  { title: "Music", description: "Create and practice musical ideas", icon: Music, order: 50, href: "https://music.dirkhierold.de" },
]

/** A home-page tile: an app inside this site (`to`) or one still hosted elsewhere (`href`). */
type Tile = AppMeta & { key: string } & ({ to: string } | { href: string })

export function Home() {
  const tiles: Tile[] = [
    ...apps.map((app) => ({ ...app, key: app.slug, to: `/${app.slug}` })),
    ...EXTERNAL_APPS.map((app) => ({ ...app, key: app.href })),
  ].sort((a, b) => a.order - b.order)

  return (
    <>
      <section className="flex flex-col items-center gap-6 py-8 text-center sm:flex-row sm:items-start sm:text-left">
        <Link to="/about" className="shrink-0">
          <img
            src="/dirk-avatar.jpg"
            alt="Dirk Hierold"
            className="size-32 rounded-full object-cover transition-transform hover:scale-105 sm:size-40"
          />
        </Link>
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold">Hi, I'm Dirk.</h1>
          <p className="text-muted-foreground">
            Game developer and AI enthusiast. Father of two sons, passionate about continuous learning and personal
            growth. Every commit lands on GitHub for you to fork & remix.
          </p>
          <div className="flex justify-center gap-2 sm:justify-start">
            <Button variant="outline" size="icon" asChild>
              <a href="https://github.com/DirkHierold" aria-label="GitHub" target="_blank" rel="noreferrer">
                <GithubIcon />
              </a>
            </Button>
            <Button variant="outline" size="icon" asChild>
              <a href="mailto:dirk@dirkhierold.de" aria-label="E-Mail">
                <Mail />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-8">
        <h2 className="mb-6 text-2xl font-semibold">Apps & Games</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tiles.map((tile) => (
            <AppTile key={tile.key} tile={tile} />
          ))}
        </div>
      </section>
    </>
  )
}

const TILE_LINK_CLASS = "block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"

function AppTile({ tile }: { tile: Tile }) {
  const { title, description, icon: Icon } = tile
  const external = "href" in tile
  const card = (
    <Card className="h-full transition-colors hover:bg-muted/50">
      <CardHeader>
        <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </div>
        <CardTitle className="flex items-center gap-1 text-lg font-semibold">
          {title}
          {external && <ArrowUpRight className="size-4 text-muted-foreground" aria-hidden="true" />}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
    </Card>
  )
  return external ? (
    <a href={tile.href} className={TILE_LINK_CLASS}>
      {card}
    </a>
  ) : (
    <Link to={tile.to} className={TILE_LINK_CLASS}>
      {card}
    </Link>
  )
}
