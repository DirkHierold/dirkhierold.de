import { useRef } from "react"
import { Check, Flame, X } from "lucide-react"

import { currentLine, explanationKey } from "@/apps/mathly/engine/math-engine.js"
import { MathlyHeader } from "@/apps/mathly/components/mathly-header"
import { CelebrationContent } from "@/apps/mathly/components/celebration"
import { MathBlock } from "@/apps/mathly/components/math-block"
import { GapInput } from "@/apps/mathly/components/gap-input"
import { TaskFigure, type Figure } from "@/apps/mathly/components/task-figure"
import { EXPLAIN, PROMPTS } from "@/apps/mathly/components/task-types"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { useMathFit } from "@/apps/mathly/hooks/use-math-fit"
import { type useMathFeed } from "@/apps/mathly/hooks/use-mathfeed"
import { t } from "@/apps/mathly/lib/i18n"
import { topicColor, topicName } from "@/apps/mathly/lib/series"
import { cn } from "@/lib/utils"

type Feed = ReturnType<typeof useMathFeed>
// Grade 5 tasks may carry a picture, a picture for the explanation and their own instruction.
type TaskExtras = { figure?: Figure; solution?: Figure; prompt?: { id: string; n?: number } }

export function FeedView({ feed }: { feed: Feed }) {
  const { state, daily, celebration, task, slot, currentStep, typed, locked, selected, answer, answerTyped, advance, mathError, exitRun } =
    feed
  const practiceRef = useRef<HTMLElement>(null)
  useMathFit(practiceRef, true, [task, currentStep], mathError)

  if (!task || !currentStep || !slot) return null
  const answeredWrong = locked && selected !== currentStep.answerId
  const streak = state.skills[slot.type].streak as number
  const level = state.skills[slot.type].level as number
  const explanation = EXPLAIN[explanationKey(task)]
  const { figure, solution, prompt } = task.data as TaskExtras
  // After a wrong answer the explanation picture (if any) takes the task picture's place.
  const picture = answeredWrong && solution ? solution : figure
  const showNext = Boolean(answeredWrong || celebration)
  const instruction = prompt ? t(PROMPTS[prompt.id], { n: prompt.n ?? "" }) : t(typed ? "instructionTyped" : "instruction")

  return (
    <section
      ref={practiceRef}
      className="relative grid h-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto_minmax(min-content,1fr)_auto] gap-2 px-4 pt-0 pb-3 short:grid-cols-2 short:grid-rows-[auto_auto_minmax(0,1fr)_auto] short:gap-x-4"
    >
      <MathlyHeader
        className="px-0 short:col-span-2"
        daily={daily}
        start={
          <button
            type="button"
            onClick={exitRun}
            aria-label={t("runExit")}
            className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground outline-none focus-visible:bg-accent"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        }
      />

      {celebration ? (
        <div
          role="status"
          className="relative z-[110] row-span-3 grid min-h-0 place-items-center short:col-span-2 short:row-span-2"
        >
          <CelebrationContent
            key={celebration.kind === "badge" ? celebration.id : `streak-${celebration.type}`}
            celebration={celebration}
          />
        </div>
      ) : (
        <>
      <Card className="min-h-0 gap-0 py-0 short:col-start-1 short:row-span-2 short:row-start-2">
        <CardContent className="relative min-h-0 flex-1 px-0">
          <div className="absolute inset-3 flex flex-col gap-2">
            {picture && (
              <TaskFigure
                figure={picture}
                color={topicColor(slot.type)}
                label={instruction}
                className="min-h-0 flex-[3]"
              />
            )}
            <div className={cn("relative min-h-0", picture ? "flex-[2]" : "flex-1")}>
              <MathBlock tex={currentLine(task)} kind="task" onError={mathError} />
            </div>
          </div>
        </CardContent>
      </Card>

      <p
        className={cn(
          "flex h-10 items-center justify-center text-center text-sm leading-tight short:col-start-2 short:row-start-2 sm:text-base",
          answeredWrong ? "font-medium text-destructive" : "text-muted-foreground"
        )}
      >
        {/* Only the instruction stands between task and answers; a wrong answer's explanation replaces it.
            Typed answers show the explanation on the solution card instead and label the typed answer here. */}
        <span className="line-clamp-2">
          {answeredWrong ? (typed ? t("typedYours") : explanation && t(explanation)) : instruction}
        </span>
      </p>

      {typed ? (
        <GapInput
          key={`${slot.number}:${currentStep.answerTex}`}
          parts={typed}
          locked={locked}
          correct={selected === currentStep.answerId}
          explanation={explanation && t(explanation)}
          onSubmit={answerTyped}
          onError={mathError}
          className="short:col-start-2 short:row-start-3"
        />
      ) : (
      <div className="grid min-h-0 grid-cols-2 grid-rows-2 gap-2 short:col-start-2 short:row-start-3">
        {currentStep.choices.map(
          (choice: { id: string; tex: string }, index: number) => {
            const correct = locked && choice.id === currentStep.answerId
            const wrong =
              locked &&
              choice.id === selected &&
              selected !== currentStep.answerId
            return (
              <Button
                key={choice.id}
                variant="outline"
                disabled={locked}
                onClick={() => answer(choice.id)}
                aria-label={t("answerLabel", { n: index + 1 })}
                className={cn(
                  "relative h-full min-h-11 overflow-hidden rounded-xl",
                  locked && "opacity-45",
                  correct &&
                    "border-success bg-success/10 text-success opacity-100 disabled:opacity-100 dark:border-success dark:bg-success/10",
                  wrong &&
                    "animate-shake border-destructive bg-destructive/10 text-destructive opacity-100 disabled:opacity-100 dark:border-destructive dark:bg-destructive/10"
                )}
              >
                <span className="absolute inset-x-2 inset-y-3">
                  <MathBlock tex={choice.tex} kind="choice" onError={mathError} />
                </span>
                {correct && (
                  <Check
                    className="absolute top-1.5 right-1.5 size-5"
                    aria-hidden="true"
                  />
                )}
                {wrong && (
                  <X
                    className="absolute top-1.5 right-1.5 size-5"
                    aria-hidden="true"
                  />
                )}
              </Button>
            )
          }
        )}
      </div>
      )}
        </>
      )}

      {/* Under the answers: category, level and streak, or "Weiter" in the same place when it is needed. */}
      <div className="grid h-12 *:col-start-1 *:row-start-1 short:col-span-2 short:h-10">
        <p
          aria-hidden={showNext}
          className={cn(
            "flex items-center justify-center gap-2 text-sm text-muted-foreground",
            showNext && "invisible"
          )}
        >
          <span className="font-semibold text-foreground">{topicName(slot.type)}</span>
          <span className="font-medium tabular-nums">{t("levelShort", { n: level })}</span>
          <span
            className={cn(
              "flex items-center gap-0.5 font-semibold tabular-nums",
              streak > 0 ? "text-orange-500" : "text-muted-foreground/50"
            )}
            aria-label={t("streakLabel", { n: streak })}
          >
            <Flame className="size-4" aria-hidden="true" />
            {streak}
          </span>
        </p>
        <Button
          size="lg"
          onClick={advance}
          disabled={!showNext}
          aria-hidden={!showNext}
          tabIndex={showNext ? 0 : -1}
          className={cn("h-full w-full rounded-2xl text-base font-semibold", !showNext && "invisible")}
        >
          {t("runNext")}
        </Button>
      </div>
    </section>
  )
}
