import { useLayoutEffect, useRef } from "react"
import katex from "katex"

import { locale } from "@/lib/i18n"
import { cn } from "@/lib/utils"

// The engine writes decimal commas as `{,}`; English shows a point instead.
export const DECIMAL_SIGN = (1.5).toLocaleString(locale).charAt(1)
const decimalPoint = DECIMAL_SIGN !== ","

type MathBlockProps = {
  tex: string
  kind: "task" | "choice"
  onError: (error: Error) => void
  className?: string
  /** Allows `\htmlClass` only, for the gaps of a typed answer. */
  trust?: boolean
}

export function MathBlock({ tex, kind, onError, className, trust = false }: MathBlockProps) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    try {
      element.classList.remove("math-ready")
      element.replaceChildren()
      // \mathsf sets digits and letters in KaTeX's sans-serif face.
      const localized = decimalPoint ? tex.replaceAll("{,}", ".") : tex
      katex.render(`\\mathsf{${localized}}`, element, {
        displayMode: true,
        throwOnError: true,
        trust: trust ? (context) => context.command === "\\htmlClass" : false,
        strict: (code: string) => (code === "htmlExtension" ? "ignore" : "warn"),
      })
    } catch (error) {
      onError(error as Error)
    }
  }, [tex, onError, trust])

  return (
    <div
      ref={ref}
      className={cn("math-fit", `math-${kind}`, className)}
      data-math-kind={kind}
    />
  )
}
