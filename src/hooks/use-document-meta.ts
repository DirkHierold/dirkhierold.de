import { useEffect } from "react"

type DocumentMeta = {
  title: string
  description?: string
  lang?: string
}

/**
 * Sets the tab title (and optionally the description and language) while a page or app is shown,
 * and restores the previous values when it unmounts.
 */
export function useDocumentMeta({ title, description, lang }: DocumentMeta) {
  useEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector('meta[name="description"]')
    const previous = { title: document.title, description: meta?.getAttribute("content"), lang: root.lang }

    document.title = title
    if (description !== undefined) meta?.setAttribute("content", description)
    if (lang !== undefined) root.lang = lang

    return () => {
      document.title = previous.title
      if (previous.description != null) meta?.setAttribute("content", previous.description)
      root.lang = previous.lang
    }
  }, [title, description, lang])
}
