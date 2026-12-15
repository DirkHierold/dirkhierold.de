import { LoaderCircle } from "lucide-react"
import type Phaser from "phaser"
import { useEffect, useRef, useState } from "react"

import { AppHeader } from "@/components/app-header"
import { useDocumentMeta } from "@/hooks/use-document-meta"
import { t } from "@/phaser/i18n"

type PhaserAppProps = {
  title: string
  /** Page colour around the scaled canvas. */
  background: string
  /** Loads the game's main.ts; define it at module level so it stays the same between renders. */
  load: () => Promise<{ createGame: (parent: HTMLElement) => Phaser.Game }>
}

/** Runs one Phaser game full-screen below the header. */
export function PhaserApp({ title, background, load }: PhaserAppProps) {
  useDocumentMeta({ title })
  const containerRef = useRef<HTMLDivElement>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const parent = containerRef.current
    if (!parent) return
    let instance: Phaser.Game | undefined
    let cancelled = false
    void load().then(({ createGame }) => {
      if (cancelled) return
      instance = createGame(parent)
      setLoading(false)
    })
    return () => {
      cancelled = true
      instance?.destroy(true)
    }
  }, [load])

  return (
    <div className="game-surface pt-safe-top" style={{ background }}>
      <AppHeader title={title} />
      <div ref={containerRef} className="relative min-h-0 flex-1 overflow-hidden">
        {loading && (
          <LoaderCircle
            aria-label={t("loading")}
            className="absolute inset-0 m-auto size-8 animate-spin text-muted-foreground"
          />
        )}
      </div>
    </div>
  )
}
