import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/marbly/lib/i18n"
import thumbnail from "@/apps/marbly/thumbnail.png"

export const meta: AppMeta = {
  title: "Marbly",
  description: t("description"),
  thumbnail,
  order: 10,
}
