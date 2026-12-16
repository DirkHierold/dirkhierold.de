import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/evade/lib/i18n"
import thumbnail from "@/apps/evade/thumbnail.png"

export const meta: AppMeta = {
  title: "Evade",
  description: t("description"),
  thumbnail,
  order: 32,
}
