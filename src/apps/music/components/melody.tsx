import type { JSX } from "react"

import { useLooper } from "@/apps/music/hooks/use-looper"
import { displayChord, displayNote, t } from "@/apps/music/lib/i18n"
import {
  FLUTE_FINGERINGS, FLUTE_RANGE, KALIMBA_ORDER, STRINGS, kalimbaNotes, type Instrument,
} from "@/apps/music/lib/instruments"
import { chordId, inScale, noteId, noteName, type ChordIndex } from "@/apps/music/lib/theory"
import { PRESSED, noteLook } from "@/apps/music/components/note-look"
import { PlaySurface } from "@/apps/music/components/play-surface"
import { useCurrentChord, useMusic } from "@/apps/music/store"
import { cn } from "@/lib/utils"

interface ViewProps {
  keyRoot: number
  chord: ChordIndex | null
  pressed: ReadonlySet<string>
}

const play = (midi: number) => `n:${midi}`
const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i)

/** The melody instrument, as itself or as the matrix; its notes light up with the sounding chord. */
export function Melody() {
  const looper = useLooper()
  const keyRoot = useMusic((s) => s.keyRoot)
  const instrument = useMusic((s) => s.instrument)
  const layout = useMusic((s) => s.melodyLayout)
  const chord = useCurrentChord()
  const midiOf = (key: string) => Number(key.slice(2))
  const View = layout === "matrix" ? Matrix : VIEWS[instrument]

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="h-4 text-xs text-muted-foreground">
        {chord !== null && t("fits", { chord: displayChord(chordId(chord, keyRoot)) })}
      </p>
      <PlaySurface
        className="flex min-h-0 flex-1 flex-col"
        onDown={(key) => looper.noteDown(midiOf(key))}
        onUp={(key) => looper.noteUp(midiOf(key))}
      >
        {(pressed) => <View keyRoot={keyRoot} chord={chord} pressed={pressed} />}
      </PlaySurface>
    </div>
  )
}

/** The free play of before: whole tones to the right, semitones upwards, the lowest note bottom left. */
function Matrix({ keyRoot, chord, pressed }: ViewProps) {
  const rows = range(0, 8).reverse()
  return (
    <div className="grid flex-1 grid-cols-6 grid-rows-8 gap-1">
      {rows.flatMap((row) =>
        range(0, 6).map((col) => {
          const midi = 60 + col * 2 + row
          return (
            <button
              key={midi}
              type="button"
              data-play={play(midi)}
              aria-label={displayNote(noteId(midi, keyRoot))}
              className={cn("rounded-md text-sm font-bold transition-transform duration-75", noteLook(midi, keyRoot, chord), pressed.has(play(midi)) && PRESSED)}
            >
              {displayNote(noteName(midi, keyRoot))}
            </button>
          )
        }),
      )}
    </div>
  )
}

const WHITE = [0, 2, 4, 5, 7, 9, 11]
const BLACK = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]] as const

/** Two octaves of piano keys, the higher one on top. */
function Piano({ keyRoot, chord, pressed }: ViewProps) {
  return (
    <div className="flex flex-1 flex-col gap-3">
      {[72, 60].map((octave) => (
        <div key={octave} className="relative flex flex-1 gap-0.75">
          {WHITE.map((pc) => {
            const midi = octave + pc
            return (
              <button
                key={midi}
                type="button"
                data-play={play(midi)}
                aria-label={displayNote(noteId(midi, keyRoot))}
                className={cn("flex flex-1 items-end justify-center rounded-b-lg pb-2.5 text-sm font-bold", noteLook(midi, keyRoot, chord), pressed.has(play(midi)) && "brightness-90 dark:brightness-125")}
              >
                {displayNote(noteName(midi, keyRoot))}
              </button>
            )
          })}
          {BLACK.map(([pc, after]) => {
            const midi = octave + pc
            const look = noteLook(midi, keyRoot, chord)
            const lit = look.startsWith("fn-")
            return (
              <button
                key={midi}
                type="button"
                data-play={play(midi)}
                aria-label={displayNote(noteId(midi, keyRoot))}
                style={{ left: `calc(${((after + 1) / 7) * 100}% - 4.5%)` }}
                className={cn(
                  "absolute top-0 flex h-[58%] w-[9%] items-end justify-center rounded-b-md pb-1.5 text-[10px] font-semibold",
                  lit ? look : inScale(midi, keyRoot) ? "bg-foreground text-background" : "bg-[color-mix(in_srgb,var(--muted-foreground)_55%,var(--background))] text-background",
                  pressed.has(play(midi)) && "brightness-75 dark:brightness-125",
                )}
              >
                {displayNote(noteName(midi, keyRoot))}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/** A fretboard lying across the screen like a tab: highest string on top, open strings left of the nut. */
function Fretboard({ keyRoot, chord, pressed, strings, frets }: ViewProps & { strings: number[]; frets: number }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex h-4 pl-7 text-[11px] font-semibold text-muted-foreground">
        {range(0, frets + 1).map((fret) => (
          <span key={fret} className="flex-1 text-center">{fret === 0 ? t("openString") : fret}</span>
        ))}
      </div>
      <div className="flex flex-1 flex-col rounded-lg border bg-muted/40 py-1">
        {strings.map((open, index) => {
          const name = displayNote(noteName(open, keyRoot))
          return (
            <div key={index} className="flex flex-1">
              <span className="flex w-7 items-center justify-center text-xs font-bold text-muted-foreground">{name}</span>
              {range(0, frets + 1).map((fret) => {
                const midi = open + fret
                return (
                  <button
                    key={fret}
                    type="button"
                    data-play={play(midi)}
                    aria-label={`${displayNote(noteId(midi, keyRoot))}, ${t("string", { name })}, ${t("fret", { n: fret })}`}
                    className={cn("relative flex flex-1 items-center justify-center", fret === 0 ? "border-r-4 border-foreground" : "border-r-2 border-border")}
                  >
                    <span className="absolute inset-x-0 top-1/2 bg-muted-foreground/50" style={{ height: 1 + (index / strings.length) * 2.5 }} />
                    <span className={cn("relative flex size-9 max-h-[90%] max-w-[90%] items-center justify-center rounded-full text-xs font-bold transition-transform duration-75", noteLook(midi, keyRoot, chord), pressed.has(play(midi)) && PRESSED)}>
                      {displayNote(noteName(midi, keyRoot))}
                    </span>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** Recorder: every semitone from low (bottom) to high, each with its fingering; slide for legato. */
function Flute({ keyRoot, chord, pressed }: ViewProps) {
  const notes = range(FLUTE_RANGE.low, FLUTE_RANGE.high - FLUTE_RANGE.low + 1).reverse()
  return (
    <div className="flex flex-1 flex-col gap-0.5">
      {notes.map((midi) => {
        const holes = FLUTE_FINGERINGS[midi - FLUTE_RANGE.low].split("")
        const look = noteLook(midi, keyRoot, chord)
        return (
          <button
            key={midi}
            type="button"
            data-play={play(midi)}
            aria-label={displayNote(noteId(midi, keyRoot))}
            className={cn("flex min-h-0 flex-1 items-center gap-4 rounded-md px-3", look, pressed.has(play(midi)) && "brightness-90 dark:brightness-125")}
          >
            <span className="w-10 text-left text-sm font-bold">{displayNote(noteName(midi, keyRoot))}</span>
            <span className="flex items-center gap-1.5" aria-label={t("fingering")}>
              {holes.map((hole, index) => (
                <span
                  key={index}
                  className={cn("size-2.5 rounded-full border-[1.5px] border-current", index === 0 && "mr-2", index === 3 && "mr-2")}
                  style={{ background: hole === "1" ? "currentColor" : hole === "2" ? "linear-gradient(90deg, currentColor 50%, transparent 50%)" : undefined }}
                />
              ))}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** Kalimba: eight tines of the key's pentatonic, the lowest in the middle; longer tine, lower note. */
function Kalimba({ keyRoot, chord, pressed }: ViewProps) {
  const notes = kalimbaNotes(keyRoot)
  return (
    <div className="flex flex-1 flex-col">
      <div className="relative z-10 h-3.5 shrink-0 rounded-full bg-foreground" />
      <div className="-mt-1 flex flex-1 items-start gap-1.5 px-1.5">
        {KALIMBA_ORDER.map((index) => {
          const midi = notes[index]
          return (
            <button
              key={midi}
              type="button"
              data-play={play(midi)}
              aria-label={displayNote(noteId(midi, keyRoot))}
              style={{ height: `${100 - index * 6}%` }}
              className={cn("flex flex-1 items-end justify-center rounded-b-2xl pb-3.5 text-sm font-bold transition-transform duration-75", noteLook(midi, keyRoot, chord), pressed.has(play(midi)) && "translate-y-1 brightness-90 dark:brightness-125")}
            >
              {displayNote(noteName(midi, keyRoot))}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const VIEWS: Record<Instrument, (props: ViewProps) => JSX.Element> = {
  piano: Piano,
  guitar: (props) => <Fretboard {...props} strings={STRINGS.guitar} frets={6} />,
  ukulele: (props) => <Fretboard {...props} strings={STRINGS.ukulele} frets={7} />,
  kalimba: Kalimba,
  flute: Flute,
}
