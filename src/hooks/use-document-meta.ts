import { useEffect } from "react"

type DocumentMeta = {
  title: string
  description?: string
}

/**
 * Sets the tab title (and optionally the description) while a page or app is shown,
 * and restores the previous values when it unmounts.
 */
export function useDocumentMeta({ title, description }: DocumentMeta) {
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]')
    const previous = { title: document.title, description: meta?.getAttribute("content") }

    document.title = title
    if (description !== undefined) meta?.setAttribute("content", description)

    return () => {
      document.title = previous.title
      if (previous.description != null) meta?.setAttribute("content", previous.description)
    }
  }, [title, description])
}
