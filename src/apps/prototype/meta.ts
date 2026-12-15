import { Gamepad2 } from "lucide-react"

import type { AppMeta } from "@/lib/app-meta"
import { t } from "@/phaser/i18n"

export const meta: AppMeta = {
  title: "Prototype",
  description: t("prototype"),
  icon: Gamepad2,
  thumbnail: "/game-assets/images/prototype.png",
  order: 30,
}
