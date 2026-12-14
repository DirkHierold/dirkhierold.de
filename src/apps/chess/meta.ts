import { Crown } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/chess/lib/i18n"

export const meta: AppMeta = {
  title: "Chess",
  description: t("description"),
  icon: Crown,
  order: 20,
}
