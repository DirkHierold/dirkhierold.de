import { useEffect } from "react"

import { gamePalette, onThemeChange } from "@/game/palette"

// Keeps the browser UI colour in sync with the theme class set by ThemeProvider.
export function useThemeColorMeta() {
  useEffect(() => {
    const sync = () => {
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", gamePalette().background)
    }
    sync()
    return onThemeChange(sync)
  }, [])
}
