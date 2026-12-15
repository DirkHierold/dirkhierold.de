import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"
import thumbnail from "@/apps/dash/thumbnail.png"

export const meta: AppMeta = {
  title: "Dash",
  description: t("dash"),
  thumbnail,
  order: 33,
}
