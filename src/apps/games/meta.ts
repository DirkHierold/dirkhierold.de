import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/games/lib/i18n"

export const meta: AppMeta = {
  title: "Games",
  description: t("description"),
  icon: Gamepad2,
  order: 30,
}
