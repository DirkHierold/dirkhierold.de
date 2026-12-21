import "@/apps/music/music.css"

import { ChordPad } from "@/apps/music/components/chord-pad"
import { Melody } from "@/apps/music/components/melody"
import { Rhythm } from "@/apps/music/components/rhythm"
import { InstrumentBar, TabBar } from "@/apps/music/components/toolbar"
import { Transport } from "@/apps/music/components/transport"
import { LooperProvider } from "@/apps/music/hooks/use-looper"
import { t } from "@/apps/music/lib/i18n"
import { useMusic } from "@/apps/music/store"
import { AppHeader } from "@/components/app-header"
import { useDocumentMeta } from "@/hooks/use-document-meta"

/** Music: a looper with a chord track, a melody track and a rhythm track. */
export default function MusicApp() {
  useDocumentMeta({ title: t("title"), description: t("description") })
  const tab = useMusic((s) => s.tab)

  return (
    <div className="app-surface flex flex-col bg-background pt-safe-top">
      <AppHeader title={t("title")} />
      <LooperProvider>
        <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-3 px-4 pb-safe-bottom">
          <Transport />
          <TabBar />
          {tab === "chords" && <ChordPad />}
          {tab === "melody" && (
            <>
              <InstrumentBar track="melody" />
              <Melody />
            </>
          )}
          {tab === "rhythm" && (
            <>
              <InstrumentBar track="rhythm" />
              <Rhythm />
            </>
          )}
        </main>
      </LooperProvider>
    </div>
  )
}
