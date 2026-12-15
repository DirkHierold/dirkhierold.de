import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"

export const meta: AppMeta = {
  title: "Rescue",
  description: t("rescue"),
  icon: Gamepad2,
  thumbnail: "/game-assets/images/rescue.png",
  order: 31,
}
