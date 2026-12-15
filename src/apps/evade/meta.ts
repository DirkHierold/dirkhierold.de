import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"
import thumbnail from "@/apps/evade/thumbnail.png"

export const meta: AppMeta = {
  title: "Evade",
  description: t("evade"),
  thumbnail,
  order: 32,
}
