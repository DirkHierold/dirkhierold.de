import { Orbit } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/balancly/lib/i18n"

export const meta: AppMeta = {
  title: "Balancly",
  description: t("description"),
  icon: Orbit,
  order: 15,
}
