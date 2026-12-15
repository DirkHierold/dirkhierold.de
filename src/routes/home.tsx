import { Mail } from "lucide-react"
import { Link } from "react-router"

import { apps, type AppEntry } from "@/apps"
import { GithubIcon } from "@/components/github-icon"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { t } from "@/lib/messages"

export function Home() {
  return (
    <>
      <section className="flex flex-col items-center gap-6 py-8 text-center sm:flex-row sm:items-start sm:text-left">
        <img
          src="/dirk-avatar.jpg"
          alt="Dirk Hierold"
          className="size-32 shrink-0 rounded-full object-cover sm:size-40"
        />
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold">{t("heroTitle")}</h1>
          <p className="text-muted-foreground">{t("heroText")}</p>
          <div className="flex justify-center gap-2 sm:justify-start">
            <Button variant="outline" size="icon" asChild>
              <a href="https://github.com/DirkHierold" aria-label="GitHub" target="_blank" rel="noreferrer">
                <GithubIcon />
              </a>
            </Button>
            <Button variant="outline" size="icon" asChild>
              <a href="mailto:dirk@dirkhierold.de" aria-label={t("email")}>
                <Mail />
              </a>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-8">
        <h2 className="mb-6 text-2xl font-semibold">{t("appsTitle")}</h2>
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
  const { slug, title, description, icon: Icon, thumbnail } = app
  return (
    <Link to={`/${slug}`} className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
      <Card className="h-full transition-colors hover:bg-muted/50">
        <CardHeader>
          {thumbnail ? (
            <img src={thumbnail} alt="" className="mb-2 size-10 rounded-lg object-cover" />
          ) : (
            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden="true" />
            </div>
          )}
          <CardTitle className="text-lg font-semibold">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
      </Card>
    </Link>
  )
}
