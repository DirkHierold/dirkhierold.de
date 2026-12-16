import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/apps/poke-zen/lib/i18n"
import thumbnail from "@/apps/poke-zen/thumbnail.png"

export const meta: AppMeta = {
  title: "PokeZen",
  description: t("description"),
  thumbnail,
  order: 45,
}
