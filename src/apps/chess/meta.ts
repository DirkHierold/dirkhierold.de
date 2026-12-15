import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/chess/lib/i18n"
import thumbnail from "@/apps/chess/thumbnail.png"

export const meta: AppMeta = {
  title: "Chess",
  description: t("description"),
  thumbnail,
  order: 20,
}
