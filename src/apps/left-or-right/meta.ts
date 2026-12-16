import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/left-or-right/lib/i18n"
import thumbnail from "@/apps/left-or-right/thumbnail.png"

export const meta: AppMeta = {
  title: "Left or Right",
  description: t("description"),
  thumbnail,
  order: 34,
}
