import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"

export const meta: AppMeta = {
  title: "Dash",
  description: t("dash"),
  icon: Gamepad2,
  thumbnail: "/game-assets/images/dash.png",
  order: 33,
}
