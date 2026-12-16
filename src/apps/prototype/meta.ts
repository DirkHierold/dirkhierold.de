import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/prototype/lib/i18n"
import thumbnail from "@/apps/prototype/thumbnail.png"

export const meta: AppMeta = {
  title: "Prototype",
  description: t("description"),
  thumbnail,
  order: 30,
}
