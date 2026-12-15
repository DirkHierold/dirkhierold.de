import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"
import thumbnail from "@/apps/rescue/thumbnail.png"

export const meta: AppMeta = {
  title: "Rescue",
  description: t("rescue"),
  thumbnail,
  order: 31,
}
