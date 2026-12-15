/** Describes an app for the home page. Every folder in src/apps/ exports one from meta.ts. */
export type AppMeta = {
  title: string
  description: string
  /** Square screenshot shown on the tile: thumbnail.png (192 x 192) in the app folder. */
  thumbnail: string
  /** Position on the home page, ascending. */
  order: number
}
