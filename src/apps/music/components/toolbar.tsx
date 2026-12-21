import { useState } from "react"
import { ChevronDown, Drum, Grid3x3, Guitar, Music2, Piano, Wind, type LucideIcon } from "lucide-react"

import { keyName, t } from "@/apps/music/lib/i18n"
import { INSTRUMENTS, type Instrument } from "@/apps/music/lib/instruments"
import { TRACKS, type Track } from "@/apps/music/lib/loop"
import { KEY_ROOTS, noteName } from "@/apps/music/lib/theory"
import { useMusic, type Layout } from "@/apps/music/store"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

const ICONS: Record<Instrument | "drums", LucideIcon> = {
  piano: Piano, guitar: Guitar, ukulele: Guitar, kalimba: Music2, flute: Wind, drums: Drum,
}

/** Chords, melody or rhythm: the tab is also the track that records. The key sits beside it. */
export function TabBar() {
  const tab = useMusic((s) => s.tab)
  const setTab = useMusic((s) => s.setTab)
  const keyRoot = useMusic((s) => s.keyRoot)
  const setKey = useMusic((s) => s.setKey)

  return (
    <div className="flex items-center gap-2">
      <ToggleGroup
        type="single"
        spacing={0}
        value={tab}
        onValueChange={(value) => value && setTab(value as Track)}
        className="grid flex-1 grid-cols-3 rounded-lg bg-muted p-0.75"
      >
        {TRACKS.map((track) => (
          <ToggleGroupItem key={track} value={track} className="h-9 rounded-md! font-semibold data-[state=on]:bg-background data-[state=on]:shadow-sm">
            {t(track)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="lg" aria-label={t("key")} className="font-semibold">
            {keyName(noteName(keyRoot, keyRoot))}
            <ChevronDown />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuRadioGroup value={String(keyRoot)} onValueChange={(value) => setKey(Number(value))}>
            {KEY_ROOTS.map((root) => (
              <DropdownMenuRadioItem key={root} value={String(root)}>{keyName(noteName(root, root))}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** Above the melody and rhythm: which instrument, and whether it is played as itself or as the matrix. */
export function InstrumentBar({ track }: { track: "melody" | "rhythm" }) {
  const instrument = useMusic((s) => s.instrument)
  const layout = useMusic((s) => (track === "melody" ? s.melodyLayout : s.rhythmLayout))
  const setLayout = useMusic((s) => s.setLayout)
  const [choosing, setChoosing] = useState(false)
  const name = track === "melody" ? instrument : "drums"
  const Icon = ICONS[name]

  return (
    <div className="flex items-center gap-2">
      {track === "melody" ? (
        <Button variant="outline" size="lg" onClick={() => setChoosing(true)} aria-label={t("chooseInstrument", { name: t(name) })} className="font-semibold">
          <Icon />
          {t(name)}
          <ChevronDown />
        </Button>
      ) : (
        <span className="flex h-10 items-center gap-2 px-1 text-sm font-semibold"><Icon className="size-4" />{t(name)}</span>
      )}
      <div className="flex-1" />
      <ToggleGroup
        type="single"
        spacing={0}
        value={layout}
        onValueChange={(value) => value && setLayout(track, value as Layout)}
        aria-label={t("layout")}
        className="rounded-lg bg-muted p-0.75"
      >
        <ToggleGroupItem value="instrument" aria-label={t("layoutInstrument")} className="h-8.5 w-10 rounded-md! data-[state=on]:bg-background data-[state=on]:shadow-sm">
          <Icon />
        </ToggleGroupItem>
        <ToggleGroupItem value="matrix" aria-label={t("layoutMatrix")} className="h-8.5 w-10 rounded-md! data-[state=on]:bg-background data-[state=on]:shadow-sm">
          <Grid3x3 />
        </ToggleGroupItem>
      </ToggleGroup>
      {track === "melody" && <InstrumentSheet open={choosing} onOpenChange={setChoosing} />}
    </div>
  )
}

/** The sheet from below: the sound on top, the layout under it. */
function InstrumentSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const instrument = useMusic((s) => s.instrument)
  const setInstrument = useMusic((s) => s.setInstrument)
  const layout = useMusic((s) => s.melodyLayout)
  const setLayout = useMusic((s) => s.setLayout)
  const tile = (selected: boolean) =>
    cn("rounded-xl border bg-background transition-colors", selected ? "border-2 border-foreground" : "border-border hover:bg-muted")

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" showCloseButton={false} className="mx-auto max-w-lg gap-4 rounded-t-2xl px-5 pt-3 pb-safe-bottom">
        <span className="mx-auto h-1.5 w-10 rounded-full bg-muted-foreground/30" />
        <SheetTitle className="text-lg font-bold">{t("instrument")}</SheetTitle>
        <SheetDescription className="sr-only">{t("chooseInstrument", { name: t(instrument) })}</SheetDescription>
        <div className="grid grid-cols-3 gap-2.5">
          {INSTRUMENTS.map((option) => {
            const Icon = ICONS[option]
            return (
              <button
                key={option}
                type="button"
                aria-pressed={option === instrument}
                onClick={() => setInstrument(option)}
                className={cn(tile(option === instrument), "flex h-22 flex-col items-center justify-center gap-2 text-sm font-semibold")}
              >
                <Icon className="size-7" />
                {t(option)}
              </button>
            )
          })}
        </div>
        <SheetTitle className="mt-1 text-lg font-bold">{t("layout")}</SheetTitle>
        <div className="grid grid-cols-2 gap-2.5">
          {(["instrument", "matrix"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === layout}
              onClick={() => setLayout("melody", option)}
              className={cn(tile(option === layout), "flex flex-col gap-1 p-3 text-left")}
            >
              <span className="text-sm font-bold">{option === "matrix" ? t("layoutMatrix") : t(instrument)}</span>
              <span className="text-xs text-muted-foreground">{option === "matrix" ? t("layoutMatrixHint") : t("layoutInstrumentHint")}</span>
            </button>
          ))}
        </div>
        <Button size="lg" className="h-12 text-base" onClick={() => onOpenChange(false)}>{t("done")}</Button>
      </SheetContent>
    </Sheet>
  )
}
