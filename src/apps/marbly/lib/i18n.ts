import { createTranslator } from '@/lib/i18n';

export const t = createTranslator({
  de: {
    description: 'Roll die Murmel über die Rampe in den Zielring.',
    readyText: 'Roll die Murmel über die Rampe in den Zielring. Fällst du runter, ist das Spiel vorbei.',
    start: 'Spiel starten',
    wonTitle: 'Geschafft!',
    wonText: 'Du hast das Ziel erreicht.',
    playAgain: 'Nochmal spielen',
    lostTitle: 'Game Over',
    lostText: 'Die Murmel ist von der Plattform gefallen.',
    tryAgain: 'Nochmal versuchen',
    restart: 'Neu starten',
    tilt: 'Neigen',
  },
  en: {
    description: 'Roll the marble over the ramp into the target ring.',
    readyText: 'Roll the marble over the ramp into the target ring. If you fall off, the game is over.',
    start: 'Start game',
    wonTitle: 'Well done!',
    wonText: 'You reached the goal.',
    playAgain: 'Play again',
    lostTitle: 'Game Over',
    lostText: 'The marble fell off the platform.',
    tryAgain: 'Try again',
    restart: 'Restart',
    tilt: 'Tilt',
  },
});
