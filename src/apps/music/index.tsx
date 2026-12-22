import "@/apps/music/music.css"

import { Suspense, lazy, useState } from "react"
import { Settings } from "lucide-react"

import { ChordPad } from "@/apps/music/components/chord-pad"
import { Melody } from "@/apps/music/components/melody"
import { Rhythm } from "@/apps/music/components/rhythm"
import { TabBar } from "@/apps/music/components/toolbar"
import { Transport } from "@/apps/music/components/transport"
import { LooperProvider } from "@/apps/music/hooks/use-looper"
import { t } from "@/apps/music/lib/i18n"
import { useMusic } from "@/apps/music/store"
import { AppHeader } from "@/components/app-header"
import { Button } from "@/components/ui/button"
import { useDocumentMeta } from "@/hooks/use-document-meta"

const SettingsView = lazy(() => import("@/apps/music/components/settings-view"))

/**
 * Music: a looper with a chord track, a melody track and a rhythm track. The play view keeps only
 * record, play, the timeline and the instrument; mixer and settings have a view of their own.
 */
export default function MusicApp() {
  useDocumentMeta({ title: t("title"), description: t("description") })
  const tab = useMusic((s) => s.tab)
  const [settings, setSettings] = useState(false)

  return (
    <div className="app-surface flex flex-col bg-background pt-safe-top">
      <LooperProvider>
        {settings ? (
          <>
            <AppHeader title={t("settings")} back={() => setSettings(false)} />
            <Suspense fallback={null}>
              <SettingsView />
            </Suspense>
          </>
        ) : (
          <>
            <AppHeader
              title={t("title")}
              end={
                <Button variant="outline" size="icon" aria-label={t("openSettings")} onClick={() => setSettings(true)}>
                  <Settings />
                </Button>
              }
            />
            <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-3 px-4 pb-safe-bottom">
              <Transport />
              <TabBar />
              {tab === "chords" && <ChordPad />}
              {tab === "melody" && <Melody />}
              {tab === "rhythm" && <Rhythm />}
            </main>
          </>
        )}
      </LooperProvider>
    </div>
  )
}
