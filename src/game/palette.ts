export type GameTheme = "light" | "dark"

/** The colours every game draws with. Hex, so canvas, Three.js and colour maths can all use them. */
export type GamePalette = {
  /** The page behind the field; must equal --background in styles.css so the header blends in. */
  background: string
  /** A play area inside the field (e.g. Rescue's grid); equals --muted. */
  surface: string
  foreground: string
  /** Particle trails: a grey that shows on both backgrounds. */
  trail: string
  player: string
  target: string
  enemy: string
  /** The player right after a hit. */
  hurt: string
  /** Spikes and other things that hurt. */
  hazard: string
  /** Platforms and walls. */
  block: string
  /** Eyes and mouths on the coloured characters. */
  face: string
}

const SHARED = {
  player: "#ffff00",
  target: "#ffff00",
  enemy: "#ff6666",
  hurt: "#ff0000",
  hazard: "#ff6666",
  face: "#000000",
}

export const GAME_PALETTES: Record<GameTheme, GamePalette> = {
  light: {
    ...SHARED,
    background: "#ffffff",
    surface: "#f5f5f5",
    foreground: "#0a0a0a",
    trail: "#a3a3a3",
    block: "#a3a3a3",
  },
  dark: {
    ...SHARED,
    background: "#0a0a0a",
    surface: "#262626",
    foreground: "#fafafa",
    trail: "#737373",
    block: "#525252",
  },
}

/** The theme ThemeProvider set on <html>. */
export function currentTheme(): GameTheme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light"
}

export function gamePalette(): GamePalette {
  return GAME_PALETTES[currentTheme()]
}

/** Calls back whenever the theme changes; returns the function that stops listening. */
export function onThemeChange(callback: () => void): () => void {
  const observer = new MutationObserver(callback)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}
