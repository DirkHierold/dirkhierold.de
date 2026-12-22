import type { ReactNode } from "react"
import { ChevronDown, Guitar, Metronome, Music2, Piano, Trash2, Undo2, Volume2, VolumeX, Wind, type LucideIcon } from "lucide-react"

import { keyName, t } from "@/apps/music/lib/i18n"
import { INSTRUMENTS, type Instrument } from "@/apps/music/lib/instruments"
import { BAR_OPTIONS, METERS, TRACKS, type Bars, type Meter, type Track } from "@/apps/music/lib/loop"
import { KEY_ROOTS, noteName } from "@/apps/music/lib/theory"
import { TEMPO_RANGE, useMusic } from "@/apps/music/store"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

const ICONS: Record<Instrument, LucideIcon> = {
  piano: Piano, guitar: Guitar, ukulele: Guitar, kalimba: Music2, flute: Wind,
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h2>
      {children}
    </section>
  )
}

/** A row of equal segments, one of them chosen. */
function Segments<T extends string | number>({ label, options, value, onChange, format }: {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  format: (value: T) => string
}) {
  return (
    <ToggleGroup
      type="single"
      spacing={0}
      value={String(value)}
      onValueChange={(picked) => {
        const option = options.find((o) => String(o) === picked)
        if (option !== undefined) onChange(option)
      }}
      aria-label={label}
      className="grid w-full rounded-lg bg-muted p-0.75"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => (
        <ToggleGroupItem key={String(option)} value={String(option)} className="h-9 rounded-md! font-semibold data-[state=on]:bg-background data-[state=on]:shadow-sm">
          {format(option)}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

/** One track in the mixer: mute, undo the last take, clear, and its volume. */
function TrackRow({ track }: { track: Track }) {
  const muted = useMusic((s) => s.muted[track])
  const volume = useMusic((s) => s.volume[track])
  const toggleMute = useMusic((s) => s.toggleMute)
  const undo = useMusic((s) => s.undoTake)
  const clear = useMusic((s) => s.clearTrack)
  const setVolume = useMusic((s) => s.setVolume)
  const name = t(track)

  return (
    <div className="flex flex-col gap-2 rounded-xl border p-3">
      <div className="flex items-center gap-1.5">
        <span className={cn("flex-1 font-semibold", muted && "text-muted-foreground line-through")}>{name}</span>
        <Button variant="outline" size="icon" aria-label={`${muted ? t("unmute") : t("mute")}: ${name}`} aria-pressed={muted} onClick={() => toggleMute(track)}>
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
        <Button variant="outline" size="icon" aria-label={`${t("undoTake")}: ${name}`} onClick={() => undo(track)}>
          <Undo2 />
        </Button>
        <Button variant="outline" size="icon" aria-label={`${t("clearTrack")}: ${name}`} onClick={() => clear(track)} className="text-destructive">
          <Trash2 />
        </Button>
      </div>
      <Slider
        value={[Math.round(volume * 100)]}
        min={0}
        max={100}
        step={1}
        disabled={muted}
        onValueChange={([value]) => setVolume(track, value / 100)}
        aria-label={t("volume", { name })}
        className="py-2"
      />
    </div>
  )
}

/** Everything that is set once and then played with: mixer, tempo, time signature, length, key, instrument. */
export default function SettingsView() {
  const tempo = useMusic((s) => s.tempo)
  const setTempo = useMusic((s) => s.setTempo)
  const meter = useMusic((s) => s.loop.meter)
  const setMeter = useMusic((s) => s.setMeter)
  const bars = useMusic((s) => s.loop.bars)
  const setBars = useMusic((s) => s.setBars)
  const keyRoot = useMusic((s) => s.keyRoot)
  const setKey = useMusic((s) => s.setKey)
  const instrument = useMusic((s) => s.instrument)
  const setInstrument = useMusic((s) => s.setInstrument)
  const metronome = useMusic((s) => s.metronome)
  const toggleMetronome = useMusic((s) => s.toggleMetronome)

  return (
    <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col gap-5 overflow-y-auto px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <Section title={t("tracks")}>
        {TRACKS.map((track) => <TrackRow key={track} track={track} />)}
      </Section>

      <Section title={t("tempoLabel")}>
        <div className="flex flex-col gap-1">
          <span className="text-2xl font-bold tabular-nums">{t("tempo", { n: tempo })}</span>
          <Slider
            value={[tempo]}
            min={TEMPO_RANGE.min}
            max={TEMPO_RANGE.max}
            step={1}
            onValueChange={([value]) => setTempo(value)}
            aria-label={t("tempoLabel")}
            className="py-2"
          />
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-3">
        <Section title={t("meter")}>
          <Segments label={t("meter")} options={METERS} value={meter} onChange={(value: Meter) => setMeter(value)} format={(value) => value} />
        </Section>
        <Section title={t("barsLabel")}>
          <Segments label={t("barsLabel")} options={BAR_OPTIONS} value={bars} onChange={(value: Bars) => setBars(value)} format={(value) => String(value)} />
        </Section>
      </div>

      <Section title={t("key")}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="lg" aria-label={t("key")} className="justify-between font-semibold">
              {keyName(noteName(keyRoot, keyRoot))}
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuRadioGroup value={String(keyRoot)} onValueChange={(value) => setKey(Number(value))}>
              {KEY_ROOTS.map((root) => (
                <DropdownMenuRadioItem key={root} value={String(root)}>{keyName(noteName(root, root))}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </Section>

      <Section title={t("melodyInstrument")}>
        <div className="grid grid-cols-5 gap-1.5">
          {INSTRUMENTS.map((option) => {
            const Icon = ICONS[option]
            return (
              <button
                key={option}
                type="button"
                aria-pressed={option === instrument}
                onClick={() => setInstrument(option)}
                className={cn(
                  "flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border bg-background text-xs font-semibold transition-colors",
                  option === instrument ? "border-2 border-foreground" : "border-border hover:bg-muted",
                )}
              >
                <Icon className="size-5" />
                <span className="max-w-full truncate px-0.5">{t(option)}</span>
              </button>
            )
          })}
        </div>
      </Section>

      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <Metronome className="size-5" />
        <span className="flex-1">{t("metronomeCountIn")}</span>
        <Switch checked={metronome} onCheckedChange={toggleMetronome} />
      </label>
    </main>
  )
}
