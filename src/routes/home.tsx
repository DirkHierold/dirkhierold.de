import { Mail } from "lucide-react"
import { Link } from "react-router"

import { apps, type AppEntry } from "@/apps"
import { GithubIcon } from "@/components/github-icon"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function Home() {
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
          {apps.map((app) => (
            <AppTile key={app.slug} app={app} />
          ))}
        </div>
      </section>
    </>
  )
}

function AppTile({ app }: { app: AppEntry }) {
  const { slug, title, description, icon: Icon } = app
  return (
    <Link to={`/${slug}`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full transition-colors hover:bg-muted/50">
        <CardHeader>
          <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  )
}
