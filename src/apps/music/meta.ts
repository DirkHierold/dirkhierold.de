import { Music } from "lucide-react"

import { t } from "@/apps/music/lib/i18n"
import type { AppMeta } from "@/lib/app-meta"

export const meta: AppMeta = {
  title: "Music",
  description: t("description"),
  icon: Music,
  order: 50,
}
