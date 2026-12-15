import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/mathly/lib/i18n"
import thumbnail from "@/apps/mathly/thumbnail.png"

export const meta: AppMeta = {
  title: "Mathly",
  description: t("description"),
  thumbnail,
  order: 40,
}
