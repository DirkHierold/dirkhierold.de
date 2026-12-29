import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/sortly/lib/i18n"
import thumbnail from "@/apps/sortly/thumbnail.png"

export const meta: AppMeta = {
  title: "Sortly",
  description: t("description"),
  thumbnail,
  order: 35,
}
