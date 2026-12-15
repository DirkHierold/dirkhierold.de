import { t } from "@/apps/music/lib/i18n"
import type { AppMeta } from "@/lib/app-meta"
import thumbnail from "@/apps/music/thumbnail.png"

export const meta: AppMeta = {
  title: "Music",
  description: t("description"),
  thumbnail,
  order: 50,
}
