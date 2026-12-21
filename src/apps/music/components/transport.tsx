import { useEffect, useRef } from "react"
import { Metronome, Play, Square } from "lucide-react"

import { useLooper } from "@/apps/music/hooks/use-looper"
import { barsLabel, displayChord, t } from "@/apps/music/lib/i18n"
import { BAR_OPTIONS, STEPS_PER_BAR, TRACKS, chordLength, totalSteps, type Bars, type Loop, type Track } from "@/apps/music/lib/loop"
import { CHORDS, chordId } from "@/apps/music/lib/theory"
import { TEMPO_OPTIONS, useMusic } from "@/apps/music/store"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/** The looper: record, play, metronome, tempo and length on top, the three tracks below. */
export function Transport() {
  const looper = useLooper()
  const isPlaying = useMusic((s) => s.isPlaying)
  const isRecording = useMusic((s) => s.isRecording)
  const metronome = useMusic((s) => s.metronome)
  const toggleMetronome = useMusic((s) => s.toggleMetronome)
  const tempo = useMusic((s) => s.tempo)
  const setTempo = useMusic((s) => s.setTempo)
  const bars = useMusic((s) => s.loop.bars)
  const setBars = useMusic((s) => s.setBars)

  return (
    <section className="flex flex-col gap-2.5 rounded-xl border bg-card p-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => looper.toggleRecord()}
          aria-label={t("record")}
          aria-pressed={isRecording}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-destructive transition-colors",
            isRecording ? "bg-destructive" : "bg-background",
          )}
        >
          <span className={cn("size-4 rounded-full", isRecording ? "bg-white" : "bg-destructive")} />
        </button>
        <button
          type="button"
          onClick={() => looper.togglePlay()}
          aria-label={isPlaying ? t("stop") : t("play")}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          {isPlaying ? <Square className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
        </button>
        <div className="flex-1" />
        <Button variant="outline" size="icon" aria-label={t("metronome")} aria-pressed={metronome} onClick={toggleMetronome} className={cn(!metronome && "text-muted-foreground")}>
          <Metronome className={cn(!metronome && "opacity-50")} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" aria-label={t("tempoLabel")}>{t("tempo", { n: tempo })}</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={String(tempo)} onValueChange={(value) => setTempo(Number(value))}>
              {TEMPO_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option} value={String(option)}>{t("tempo", { n: option })}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" aria-label={t("barsLabel")}>{barsLabel(bars)}</Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={String(bars)} onValueChange={(value) => setBars(Number(value) as Bars)}>
              {BAR_OPTIONS.map((option) => (
                <DropdownMenuRadioItem key={option} value={String(option)}>{barsLabel(option)}</DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Lanes />
    </section>
  )
}

const LABEL_WIDTH = "4.5rem"

function Lanes() {
  const loop = useMusic((s) => s.loop)
  return (
    <div className="relative flex flex-col gap-1">
      <div className="grid gap-1 text-[11px] font-medium text-muted-foreground" style={{ paddingLeft: LABEL_WIDTH, gridTemplateColumns: `repeat(${loop.bars}, minmax(0, 1fr))` }}>
        {Array.from({ length: loop.bars }, (_, bar) => <span key={bar}>{bar + 1}</span>)}
      </div>
      {TRACKS.map((track) => <Lane key={track} track={track} loop={loop} />)}
      <Playhead />
    </div>
  )
}

function Lane({ track, loop }: { track: Track; loop: Loop }) {
  const tab = useMusic((s) => s.tab)
  const isRecording = useMusic((s) => s.isRecording)
  const muted = useMusic((s) => s.muted[track])
  const toggleMute = useMusic((s) => s.toggleMute)
  const undo = useMusic((s) => s.undoTake)
  const clear = useMusic((s) => s.clearTrack)
  const armed = isRecording && tab === track

  return (
    <div className="flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`${t("track")}: ${t(track)}`}
            className={cn("shrink-0 truncate rounded-md py-1 text-left text-xs font-semibold", tab === track ? "text-foreground" : "text-muted-foreground", muted && "line-through")}
            style={{ width: `calc(${LABEL_WIDTH} - 0.5rem)` }}
          >
            {t(track)}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => toggleMute(track)}>{muted ? t("unmute") : t("mute")}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => undo(track)}>{t("undoTake")}</DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onSelect={() => clear(track)}>{t("clearTrack")}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <div className={cn("relative h-7 flex-1 overflow-hidden rounded-md border bg-muted/40", armed && "border-2 border-destructive", muted && "opacity-40")}>
        <LaneEvents track={track} loop={loop} />
      </div>
    </div>
  )
}

const percent = (step: number, total: number) => `${(step / total) * 100}%`

function LaneEvents({ track, loop }: { track: Track; loop: Loop }) {
  const keyRoot = useMusic((s) => s.keyRoot)
  const total = totalSteps(loop.bars)

  if (track === "chords") {
    return loop.chords.map((event) => (
      <span
        key={event.step}
        className={cn(`fn-${CHORDS[event.chord].fn} fn-tint absolute inset-y-0.5 flex items-center justify-center overflow-hidden rounded border-t-[3px] text-xs font-bold`)}
        style={{ left: percent(event.step, total), width: `calc(${percent(Math.min(chordLength(loop.chords, event.step, total), total - event.step), total)} - 2px)` }}
      >
        {displayChord(chordId(event.chord, keyRoot))}
      </span>
    ))
  }
  if (track === "melody") {
    const pitches = loop.melody.map((n) => n.midi)
    const low = Math.min(...pitches)
    const span = Math.max(1, Math.max(...pitches) - low)
    return loop.melody.map((note) => (
      <span
        key={`${note.step}-${note.midi}`}
        className="absolute h-1 rounded-full bg-foreground"
        style={{ left: percent(note.step, total), width: `max(4px, ${percent(note.length, total)})`, bottom: `calc(${((note.midi - low) / span) * 70}% + 3px)` }}
      />
    ))
  }
  const rows = ["kick", "snare", "tomLow", "floorTom", "tomHigh", "hihatClosed", "hihatOpen", "ride", "crash"]
  return loop.rhythm.map((hit) => (
    <span
      key={`${hit.step}-${hit.drum}`}
      className="absolute size-1.5 -translate-x-1/2 rounded-full bg-foreground"
      style={{ left: percent(hit.step + 0.5, total), bottom: `calc(${(rows.indexOf(hit.drum) / (rows.length - 1)) * 70}% + 2px)` }}
    />
  ))
}

/** The red line moves with the audio clock, drawn every frame without re-rendering React. */
function Playhead() {
  const looper = useLooper()
  const line = useRef<HTMLSpanElement>(null)
  const bars = useMusic((s) => s.loop.bars)

  useEffect(() => {
    let frame = 0
    const draw = () => {
      const position = looper.engine.position()
      if (line.current) {
        line.current.style.opacity = position === null ? "0" : "1"
        line.current.style.left = `calc(${LABEL_WIDTH} + (100% - ${LABEL_WIDTH}) * ${(position ?? 0) / (bars * STEPS_PER_BAR)})`
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [looper, bars])

  return <span ref={line} className="pointer-events-none absolute top-4 -bottom-0.5 w-0.5 rounded-full bg-destructive opacity-0" />
}
