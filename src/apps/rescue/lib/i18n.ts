import { createTranslator } from "@/lib/i18n"

export const t = createTranslator({
  de: {
    description: "Ziehe den Helden zu allen Zielen",
    readyTitle: "Stirb nicht, Quadrat!",
    readyText: "Ziehe den Helden mit dem Finger oder der Maus zu allen gelben Quadraten und wieder zurück.",
    play: "Spielen",
    toMenu: "Zurück",
    level: "Level: {n}/{max}",
    deaths: "Tode: {n}",
    wonPerfect: "Du bist das beste Quadrat der Welt!",
    wonTitle: "Geschafft!",
    wonText: "Stirb nächstes Mal nicht, Quadrat!",
    newGame: "Neues Spiel",
  },
  en: {
    description: "Drag the hero to every target",
    readyTitle: "Don't die square!",
    readyText: "Drag the hero with your finger or mouse to all yellow squares and back again.",
    play: "Play",
    toMenu: "Back",
    level: "Level: {n}/{max}",
    deaths: "Deaths: {n}",
    wonPerfect: "You are the best square in the world!",
    wonTitle: "You made it!",
    wonText: "Next time don't die square!",
    newGame: "New game",
  },
})
