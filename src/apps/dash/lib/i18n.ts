import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    description: "Springe über die Stacheln",
    readyText: "Springe über die Stacheln und lande auf den Blöcken: tippen, Leertaste oder Enter.",
    start: "Spiel starten",
    progress: "Fortschritt {n} %",
    todayBest: "Heute am weitesten: {n} %",
    wonTitle: "Geschafft!",
    wonOne: "Ziel erreicht mit 1 Versuch!",
    wonMany: "Ziel erreicht mit {n} Versuchen!",
    newGame: "Neues Spiel",
  },
  en: {
    description: "Jump over the spikes",
    readyText: "Jump over the spikes and land on the blocks: tap, space bar or Enter.",
    start: "Start game",
    progress: "Progress {n} %",
    todayBest: "Furthest today: {n} %",
    wonTitle: "You made it!",
    wonOne: "You reached the goal with 1 attempt!",
    wonMany: "You reached the goal with {n} attempts!",
    newGame: "New game",
  },
})
