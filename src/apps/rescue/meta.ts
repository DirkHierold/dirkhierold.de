import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/rescue/lib/i18n"
import thumbnail from "@/apps/rescue/thumbnail.png"

export const meta: AppMeta = {
  title: "Rescue",
  description: t("description"),
  thumbnail,
  order: 31,
}
