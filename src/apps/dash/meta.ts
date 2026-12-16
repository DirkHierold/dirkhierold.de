import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/dash/lib/i18n"
import thumbnail from "@/apps/dash/thumbnail.png"

export const meta: AppMeta = {
  title: "Dash",
  description: t("description"),
  thumbnail,
  order: 33,
}
