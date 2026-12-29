import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    description: "Links oder rechts: welche Plattform hält?",
    readyText: "Links oder rechts? Eine der beiden Plattformen bricht – merke dir den Weg!",
    start: "Spiel starten",
    attempt: "Versuch {n}",
    wonTitle: "Geschafft!",
    wonOne: "Ziel erreicht mit 1 Versuch!",
    wonMany: "Ziel erreicht mit {n} Versuchen!",
    newGame: "Neues Spiel",
  },
  en: {
    description: "Left or right: which platform holds?",
    readyText: "Left or right? One of the two platforms breaks – remember the way!",
    start: "Start game",
    attempt: "Attempt {n}",
    wonTitle: "You made it!",
    wonOne: "You reached the goal with 1 attempt!",
    wonMany: "You reached the goal with {n} attempts!",
    newGame: "New game",
  },
})
