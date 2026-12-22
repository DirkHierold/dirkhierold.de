import { useEffect, useRef } from "react"
import { Play, Square } from "lucide-react"

import { useLooper } from "@/apps/music/hooks/use-looper"
import { displayChord, t } from "@/apps/music/lib/i18n"
import { DRUMS, TRACKS, chordLength, totalSteps, type Loop, type Track } from "@/apps/music/lib/loop"
import { CHORDS, chordId } from "@/apps/music/lib/theory"
import { useMusic } from "@/apps/music/store"
import { cn } from "@/lib/utils"

/** The play screen's top row: record, play and one timeline of all three tracks. Settings live elsewhere. */
export function Transport() {
  const looper = useLooper()
  const isPlaying = useMusic((s) => s.isPlaying)
  const isRecording = useMusic((s) => s.isRecording)

  return (
    <section className="flex items-center gap-2">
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
      <Timeline />
    </section>
  )
}

/** The three tracks stacked in one strip with bar lines; the recording track is tinted, muted ones fade. */
function Timeline() {
  const loop = useMusic((s) => s.loop)
  const tab = useMusic((s) => s.tab)
  const isRecording = useMusic((s) => s.isRecording)
  const muted = useMusic((s) => s.muted)

  return (
    <div role="img" aria-label={t("timeline")} className="relative flex h-11 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border bg-muted/40 py-0.5">
      {Array.from({ length: loop.bars - 1 }, (_, bar) => (
        <span key={bar} className="absolute inset-y-0 w-px bg-border" style={{ left: percent(bar + 1, loop.bars) }} />
      ))}
      {TRACKS.map((track) => (
        <div key={track} className={cn("relative min-h-0 flex-1", isRecording && tab === track && "bg-destructive/15", muted[track] && "opacity-30")}>
          <LaneEvents track={track} loop={loop} />
        </div>
      ))}
      <Playhead />
    </div>
  )
}

const percent = (step: number, total: number) => `${(step / total) * 100}%`

function LaneEvents({ track, loop }: { track: Track; loop: Loop }) {
  const keyRoot = useMusic((s) => s.keyRoot)
  const total = totalSteps(loop)

  if (track === "chords") {
    return loop.chords.map((event) => (
      <span
        key={event.step}
        className={cn(`fn-${CHORDS[event.chord].fn} fn-tint absolute inset-y-px flex items-center justify-center overflow-hidden border-l-2 text-[9px] leading-none font-bold`)}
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
        className="absolute h-0.5 rounded-full bg-foreground"
        style={{ left: percent(note.step, total), width: `max(4px, ${percent(note.length, total)})`, bottom: `${((note.midi - low) / span) * 75}%` }}
      />
    ))
  }
  // Low drums at the bottom, cymbals on top: the drum list runs from the crash down to the kick.
  return loop.rhythm.map((hit) => (
    <span
      key={`${hit.step}-${hit.drum}`}
      className="absolute size-1 -translate-x-1/2 rounded-full bg-foreground"
      style={{ left: percent(hit.step + 0.5, total), bottom: `${((DRUMS.length - 1 - DRUMS.indexOf(hit.drum)) / (DRUMS.length - 1)) * 75}%` }}
    />
  ))
}

/** The red line moves with the audio clock, drawn every frame without re-rendering React. */
function Playhead() {
  const looper = useLooper()
  const line = useRef<HTMLSpanElement>(null)
  const total = useMusic((s) => totalSteps(s.loop))

  useEffect(() => {
    let frame = 0
    const draw = () => {
      const position = looper.engine.position()
      if (line.current) {
        line.current.style.opacity = position === null ? "0" : "1"
        line.current.style.left = percent(position ?? 0, total)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [looper, total])

  return <span ref={line} className="pointer-events-none absolute inset-y-0 w-0.5 bg-destructive opacity-0" />
}
