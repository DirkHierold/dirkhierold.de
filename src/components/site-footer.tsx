import { Mail } from "lucide-react"

import { GithubIcon } from "@/components/github-icon"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/messages"

/** Contact links below every site page. */
export function SiteFooter() {
  return (
    <footer className="pb-safe-bottom">
      <div className="flex justify-center gap-2 py-4">
        <Button variant="ghost" size="icon" asChild>
          <a href="https://github.com/DirkHierold" aria-label="GitHub" target="_blank" rel="noreferrer">
            <GithubIcon />
          </a>
        </Button>
        <Button variant="ghost" size="icon" asChild>
          <a href="mailto:dirk@dirkhierold.de" aria-label={t("email")}>
            <Mail />
          </a>
        </Button>
      </div>
    </footer>
  )
}
