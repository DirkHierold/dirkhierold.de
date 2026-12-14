import type Phaser from "phaser"

import { t } from "@/apps/games/lib/i18n"

/** One Phaser game of the collection; it is served at /games/<id>. */
export type GameEntry = {
  id: string
  title: string
  description: string
  thumbnail: string
  /** Page colour around the scaled canvas, as in the game's original page. */
  background: string
  load: () => Promise<{ createGame: (parent: HTMLElement) => Phaser.Game }>
}

export const games: GameEntry[] = [
  {
    id: "prototype",
    title: "Prototype",
    description: t("prototype"),
    thumbnail: "/game-assets/images/prototype.png",
    background: "#000000",
    load: () => import("@/apps/games/prototype/main"),
  },
  {
    id: "rescue",
    title: "Rescue",
    description: t("rescue"),
    thumbnail: "/game-assets/images/rescue.png",
    background: "#87CEEB",
    load: () => import("@/apps/games/rescue/main"),
  },
  {
    id: "evade",
    title: "Evade",
    description: t("evade"),
    thumbnail: "/game-assets/images/evade.png",
    background: "#87CEEB",
    load: () => import("@/apps/games/evade/main"),
  },
  {
    id: "dash",
    title: "Dash",
    description: t("dash"),
    thumbnail: "/game-assets/images/dash.png",
    background: "#e0f7fa",
    load: () => import("@/apps/games/dash/main"),
  },
  {
    id: "left-or-right",
    title: "Left or Right",
    description: t("leftOrRight"),
    thumbnail: "/game-assets/images/leftOrRight.png",
    background: "#87CEEB",
    load: () => import("@/apps/games/left-or-right/main"),
  },
]

export const findGame = (id: string | undefined) => games.find((game) => game.id === id)
