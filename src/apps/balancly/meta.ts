import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/balancly/lib/i18n"
import thumbnail from "@/apps/balancly/thumbnail.png"

export const meta: AppMeta = {
  title: "Balancly",
  description: t("description"),
  thumbnail,
  order: 15,
}
