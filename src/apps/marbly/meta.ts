import { CircleDot } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/marbly/lib/i18n"

export const meta: AppMeta = {
  title: "Marbly",
  description: t("description"),
  icon: CircleDot,
  order: 10,
}
