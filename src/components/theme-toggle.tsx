import { Moon, Sun } from "lucide-react"

import { useTheme } from "@/components/theme-provider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

const OPTIONS = [
  { value: "light", icon: Sun, label: "Hell" },
  { value: "dark", icon: Moon, label: "Dunkel" },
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
      aria-label="Darstellung"
    >
      {OPTIONS.map(({ value, icon: Icon, label }) => (
        <ToggleGroupItem key={value} value={value} aria-label={label} className="size-9 short:size-8">
          <Icon className="size-4" />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
