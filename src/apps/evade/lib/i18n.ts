import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    description: "Weiche den Gegnern aus",
    readyText: "Ziehe mit dem Finger oder der Maus zu den gelben Quadraten. Jedes bringt einen neuen roten Gegner.",
    start: "Spiel starten",
    overTitle: "Game Over",
    overOne: "Du hast 1 Quadrat erreicht.",
    overMany: "Du hast {n} Quadrate erreicht.",
    newGame: "Neues Spiel",
    score: "Punkte: {n}",
    highscore: "Rekord: {n}",
    alltime: "Gesamt: {n}",
  },
  en: {
    description: "Dodge the enemies",
    readyText: "Drag with your finger or mouse to the yellow squares. Each one brings a new red enemy.",
    start: "Start game",
    overTitle: "Game Over",
    overOne: "You reached 1 square.",
    overMany: "You reached {n} squares.",
    newGame: "New game",
    score: "Score: {n}",
    highscore: "Best: {n}",
    alltime: "Total: {n}",
  },
})
