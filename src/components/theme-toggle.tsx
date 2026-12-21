import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { t } from "@/lib/messages"

/** One button that switches between light and dark; its icon shows the theme it switches to. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const dark = theme === "dark"
  const Icon = dark ? Sun : Moon
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? t("themeToLight") : t("themeToDark")}
    >
      <Icon />
    </Button>
  )
}
