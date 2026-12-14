import { Link } from "react-router"

import { Button } from "@/components/ui/button"

export function NotFound() {
  return (
    <section className="flex flex-col items-center gap-4 py-24 text-center">
      <h1 className="text-3xl font-semibold">404</h1>
      <p className="text-muted-foreground">Diese Seite gibt es nicht.</p>
      <Button asChild>
        <Link to="/">Zur Übersicht</Link>
      </Button>
    </section>
  )
}
