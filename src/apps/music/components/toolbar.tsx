import { t } from "@/apps/music/lib/i18n"
import { TRACKS, type Track } from "@/apps/music/lib/loop"
import { useMusic } from "@/apps/music/store"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

/** Chords, melody or rhythm: the tab is also the track that records. */
export function TabBar() {
  const tab = useMusic((s) => s.tab)
  const setTab = useMusic((s) => s.setTab)

  return (
    <ToggleGroup
      type="single"
      spacing={0}
      value={tab}
      onValueChange={(value) => value && setTab(value as Track)}
      className="grid w-full grid-cols-3 rounded-lg bg-muted p-0.75"
    >
      {TRACKS.map((track) => (
        <ToggleGroupItem key={track} value={track} className="h-9 rounded-md! font-semibold data-[state=on]:bg-background data-[state=on]:shadow-sm">
          {t(track)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
