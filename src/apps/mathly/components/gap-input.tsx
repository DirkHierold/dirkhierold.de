import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowRight, Delete } from "lucide-react"

import { entriesComplete, gapValues, pressKey } from "@/apps/mathly/engine/gaps.js"
import { DECIMAL_SIGN, MathBlock } from "@/apps/mathly/components/math-block"
import { Button } from "@/components/ui/button"
import { useMathFit } from "@/apps/mathly/hooks/use-math-fit"
import { type AnswerPart } from "@/apps/mathly/hooks/use-mathfeed"
import { t } from "@/apps/mathly/lib/i18n"
import { cn } from "@/lib/utils"

type Key = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "," | "-" | "back" | "next" | "ok"

// One keypad for every typed answer (F1 + F2): 7 8 9 ⌫ / 4 5 6 → / 1 2 3 − / , 0 OK.
const KEYS: Key[] = ["7", "8", "9", "back", "4", "5", "6", "next", "1", "2", "3", "-", ",", "0", "ok"]

const entryTex = (entry: string) => entry.replace(",", "{,}")

/**
 * The answer's structure with its numbers as gaps; tap a gap or press → to move on.
 * After a wrong answer the gaps keep the typed numbers (green where right, red where not) and the keypad
 * makes room for a card with the right answer and the explanation, so both can be compared.
 */
export function GapInput({
  parts,
  locked,
  correct,
  explanation,
  onSubmit,
  onError,
  className,
}: {
  parts: AnswerPart[]
  className?: string
  locked: boolean
  correct: boolean
  /** The rule shown on the solution card after a wrong answer. */
  explanation?: string
  onSubmit: (entries: string[]) => void
  onError: (error: Error) => void
}) {
  const values = gapValues(parts) as string[]
  const [input, setInput] = useState({ entries: values.map(() => ""), active: 0 })
  const rootRef = useRef<HTMLDivElement>(null)
  const complete = entriesComplete(input.entries) as boolean
  const missed = locked && !correct

  let gap = 0
  const tex = parts
    .map((part) => {
      if ("tex" in part) return part.tex
      const index = gap++
      const entry = input.entries[index]
      if (locked) {
        const state = correct || entry === values[index] ? "is-right" : "is-wrong"
        return `\\htmlClass{mathly-gap ${state}}{${entryTex(entry)}}`
      }
      const active = index === input.active ? " is-active" : ""
      return `\\htmlClass{mathly-gap gap-${index}${active}}{${entry ? entryTex(entry) : "\\phantom{0}"}}`
    })
    .join("")
  const solutionTex = parts.map((part) => ("tex" in part ? part.tex : entryTex(part.gap))).join("")

  useMathFit(rootRef, true, [tex, missed], onError)

  const press = useCallback(
    (key: Key) => {
      if (locked) return
      if (key === "ok") {
        if (complete) onSubmit(input.entries)
        return
      }
      setInput((current) => pressKey(current, key))
    },
    [locked, complete, onSubmit, input.entries]
  )

  // A hardware keyboard works too: digits, comma or point, minus, Backspace, Tab or → and Enter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const map: Record<string, Key> = { ",": ",", ".": ",", "-": "-", Backspace: "back", Tab: "next", ArrowRight: "next", Enter: "ok" }
      const key = /^\d$/.test(event.key) ? (event.key as Key) : map[event.key]
      if (!key || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      press(key)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [press])

  const selectGap = (target: EventTarget) => {
    const match = (target as HTMLElement).closest?.(".mathly-gap")?.className.match(/gap-(\d+)/)
    if (match && !locked) setInput((current) => ({ ...current, active: Number(match[1]) }))
  }

  return (
    <div ref={rootRef} className={cn("grid min-h-0 grid-rows-[minmax(2.75rem,1fr)_minmax(11.25rem,4fr)] gap-2 short:grid-rows-[minmax(2.5rem,1fr)_minmax(0,4fr)]", className)}>
      <div
        className={cn(
          "relative min-h-0 rounded-xl border px-3 py-1.5",
          locked && (correct ? "border-success bg-success/10" : "animate-shake border-destructive bg-destructive/10")
        )}
        onClick={(event) => selectGap(event.target)}
        aria-label={t("typedAnswerLabel")}
        role="group"
      >
        <MathBlock tex={tex} kind="task" onError={onError} trust />
      </div>
      {missed ? (
        <div
          role="status"
          className="flex min-h-0 flex-col items-center justify-center gap-2 rounded-2xl border border-success/40 bg-success/10 px-4 py-3 text-center"
        >
          <span className="text-xs font-semibold tracking-wide text-success uppercase">{t("typedSolution")}</span>
          <div className="relative h-20 min-h-0 w-full shrink text-success">
            <MathBlock tex={solutionTex} kind="task" onError={onError} />
          </div>
          {explanation && (
            <>
              <span className="w-3/5 border-t border-success/30" aria-hidden="true" />
              <p className="line-clamp-3 text-sm leading-snug font-medium sm:text-base">{explanation}</p>
            </>
          )}
        </div>
      ) : (
      <div className="grid min-h-0 grid-cols-4 grid-rows-4 gap-1.5">
        {KEYS.map((key) => (
          <Button
            key={key}
            variant={key === "ok" ? "default" : "outline"}
            disabled={locked || (key === "ok" && !complete)}
            onClick={() => press(key)}
            aria-label={key === "back" ? t("keyBack") : key === "next" ? t("keyNext") : key === "ok" ? t("keyOk") : key === "-" ? t("keyMinus") : undefined}
            className={cn("h-full min-h-0 rounded-xl text-lg font-semibold tabular-nums", key === "ok" && "col-span-2")}
          >
            {key === "back" ? <Delete className="size-5" aria-hidden="true" /> : key === "next" ? <ArrowRight className="size-5" aria-hidden="true" /> : key === "ok" ? t("keyOk") : key === "," ? DECIMAL_SIGN : key === "-" ? "−" : key}
          </Button>
        ))}
      </div>
      )}
    </div>
  )
}
