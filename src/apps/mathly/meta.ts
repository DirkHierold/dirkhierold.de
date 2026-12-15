import { Calculator } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/mathly/lib/i18n"

export const meta: AppMeta = {
  title: "Mathly",
  description: t("description"),
  icon: Calculator,
  order: 40,
}
