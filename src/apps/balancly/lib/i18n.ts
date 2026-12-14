import { createTranslator } from '@/lib/i18n';

export const t = createTranslator({
  de: {
    description: 'Sammle die gelben Kugeln und weiche den roten aus.',
    readyText: 'Sammle die gelben Kugeln. Jede bringt einen neuen roten Gegner – berührst du einen, ist das Spiel vorbei.',
    start: 'Spiel starten',
    overTitle: 'Game Over',
    overOne: 'Du hast 1 Kugel gesammelt.',
    overMany: 'Du hast {n} Kugeln gesammelt.',
    newGame: 'Neues Spiel',
    score: 'Punkte: {n}',
    highscore: 'Rekord: {n}',
    alltime: 'Gesamt: {n}',
  },
  en: {
    description: 'Collect the yellow balls and dodge the red ones.',
    readyText: 'Collect the yellow balls. Each one brings a new red enemy – touch one and the game is over.',
    start: 'Start game',
    overTitle: 'Game Over',
    overOne: 'You collected 1 ball.',
    overMany: 'You collected {n} balls.',
    newGame: 'New game',
    score: 'Score: {n}',
    highscore: 'Best: {n}',
    alltime: 'Total: {n}',
  },
});
