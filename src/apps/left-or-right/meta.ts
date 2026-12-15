import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"

export const meta: AppMeta = {
  title: "Left or Right",
  description: t("leftOrRight"),
  icon: Gamepad2,
  thumbnail: "/game-assets/images/leftOrRight.png",
  order: 34,
}
