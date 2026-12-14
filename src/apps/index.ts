import type { ComponentType } from "react"

import type { AppMeta } from "@/lib/app-meta"

/**
 * App registry by convention: every folder src/apps/<slug>/ with an index.tsx
 * (default export: the app component) and a meta.ts (export const meta: AppMeta)
 * is served at /<slug>. vite.config.ts uses the same folder list for the static route shells.
 */
const metaModules = import.meta.glob<{ meta: AppMeta }>("./*/meta.ts", { eager: true })
const componentModules = import.meta.glob<{ default: ComponentType }>("./*/index.tsx")

function slugOf(file: string): string {
  const slug = file.split("/")[1]
  if (!slug) throw new Error(`Unexpected app module path: ${file}`)
  return slug
}

export type AppEntry = AppMeta & {
  slug: string
  load: () => Promise<{ default: ComponentType }>
}

export const apps: AppEntry[] = Object.entries(componentModules)
  .map(([file, load]) => {
    const slug = slugOf(file)
    const metaModule = metaModules[`./${slug}/meta.ts`]
    if (!metaModule) throw new Error(`App "${slug}" is missing src/apps/${slug}/meta.ts`)
    return { slug, load, ...metaModule.meta }
  })
  .sort((a, b) => a.order - b.order)
