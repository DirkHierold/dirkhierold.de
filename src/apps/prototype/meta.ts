import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"
import thumbnail from "@/apps/prototype/thumbnail.png"

export const meta: AppMeta = {
  title: "Prototype",
  description: t("prototype"),
  thumbnail,
  order: 30,
}
