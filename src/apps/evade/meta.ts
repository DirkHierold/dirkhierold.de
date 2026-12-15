import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"

export const meta: AppMeta = {
  title: "Evade",
  description: t("evade"),
  icon: Gamepad2,
  thumbnail: "/game-assets/images/evade.png",
  order: 32,
}
