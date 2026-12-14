import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { t } from "@/lib/messages"

const OPTIONS = [
  { value: "light", icon: Sun, label: t("themeLight") },
  { value: "dark", icon: Moon, label: t("themeDark") },
] as const

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      spacing={0}
      value={theme}
      onValueChange={(value) => {
        if (value === "light" || value === "dark") setTheme(value)
      }}
      aria-label={t("theme")}
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} className="size-9 short:size-8">
          <Icon className="size-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
