import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    description: "Tippen zum Laufen, Schwert gegen Schleime",
    readyText: "Tippe auf den Boden, um zu laufen, und auf einen Schleim, um ihn mit dem Schwert anzugreifen.",
    start: "Spiel starten",
    overTitle: "Game Over",
    overText: "Die Schleime haben gewonnen.",
    newGame: "Neues Spiel",
  },
  en: {
    description: "Tap to walk, sword against slimes",
    readyText: "Tap the ground to run, and tap a slime to attack it with your sword.",
    start: "Start game",
    overTitle: "Game Over",
    overText: "The slimes have won.",
    newGame: "New game",
  },
})
