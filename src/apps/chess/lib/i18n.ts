import { createTranslator, locale } from '@/lib/i18n';

export const t = createTranslator({
  de: {
    title: 'Schach-Eröffnungstrainer',
    description: 'Schach-Eröffnungen mit verteilter Wiederholung lernen',
    subtitle: 'Festige dein Repertoire mit verteilter Wiederholung',
    importTitle: 'Repertoire importieren',
    importText: 'Jede Variante im PGN wird ein Kapitel, das du mit Weiß trainierst.',
    uploadFile: 'Datei hochladen',
    pasteText: 'Text einfügen',
    processing: 'Wird verarbeitet …',
    chooseFile: 'PGN-Datei wählen',
    pastePlaceholder: 'PGN-Text hier einfügen …',
    importPgn: 'PGN importieren',
    errNoMoves: 'Keine gültigen Züge in der PGN-Datei gefunden.',
    errParseFile: 'Die PGN-Datei konnte nicht gelesen werden. Bitte prüfe das Format.',
    errEmptyText: 'Bitte gib PGN-Text ein.',
    errParseText: 'Der PGN-Text konnte nicht gelesen werden. Bitte prüfe das Format.',
    confirmDelete: 'Dieses Repertoire wirklich löschen?',
    repertoireName: 'Repertoire vom {date}',
    emptyTitle: 'Noch keine Repertoires',
    emptyText: 'Lade eine PGN-Datei hoch, um loszulegen.',
    dueBadge: '{n} fällig',
    deleteRepertoire: 'Repertoire löschen',
    totalCards: 'Karten',
    accuracy: 'Genauigkeit',
    streak: 'Serie',
    streakBest: 'Serie (beste {n})',
    lastStudied: 'Zuletzt geübt: {when}',
    dueOf: '{due} von {total} zur Wiederholung fällig',
    noChapters: 'Keine Kapitel gefunden',
    chapter: 'Kapitel {n}',
    chapterFallback: 'Kapitel',
    due: 'Fällig',
    dueNow: 'jetzt fällig',
    mistakes: 'Fehler',
    completed: 'Abgeschlossen',
    nextReview: 'Nächste Wiederholung: {when}',
    autoPlaying: 'Spiele bis zum ersten Fehler vor …',
  },
  en: {
    title: 'Chess Opening Trainer',
    description: 'Master chess openings with spaced repetition',
    subtitle: 'Master your repertoire with spaced repetition',
    importTitle: 'Import a repertoire',
    importText: 'Each line of the PGN becomes a chapter you train as White.',
    uploadFile: 'Upload file',
    pasteText: 'Paste text',
    processing: 'Processing…',
    chooseFile: 'Choose PGN file',
    pastePlaceholder: 'Paste your PGN text here…',
    importPgn: 'Import PGN',
    errNoMoves: 'No valid moves found in PGN file',
    errParseFile: 'Failed to parse PGN file. Please check the file format.',
    errEmptyText: 'Please enter PGN text',
    errParseText: 'Failed to parse PGN text. Please check the format.',
    confirmDelete: 'Are you sure you want to delete this repertoire?',
    repertoireName: 'Repertoire {date}',
    emptyTitle: 'No repertoires yet',
    emptyText: 'Upload a PGN file to get started',
    dueBadge: '{n} due',
    deleteRepertoire: 'Delete repertoire',
    totalCards: 'Total cards',
    accuracy: 'Accuracy',
    streak: 'Streak',
    streakBest: 'Streak (best {n})',
    lastStudied: 'Last studied: {when}',
    dueOf: '{due} of {total} due for review',
    noChapters: 'No chapters found',
    chapter: 'Chapter {n}',
    chapterFallback: 'Chapter',
    due: 'Due',
    dueNow: 'due now',
    mistakes: 'Mistakes',
    completed: 'Completed',
    nextReview: 'Next review: {when}',
    autoPlaying: 'Auto-playing to first mistake…',
  },
});

const DAY = 1000 * 60 * 60 * 24;
const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

/** "today", "yesterday", "3 days ago", or the date for anything older than a week. */
export function formatPastDate(timestamp: number): string {
  const diffDays = Math.floor((Date.now() - timestamp) / DAY);
  if (diffDays < 7) return relative.format(-diffDays, 'day');
  return new Date(timestamp).toLocaleDateString(locale);
}

/** "due now", "tomorrow", "in 3 days", "in 2 weeks", "in 4 months". */
export function formatNextReview(timestamp: number): string {
  const now = Date.now();
  if (timestamp <= now) return t('dueNow');
  const diffDays = Math.ceil((timestamp - now) / DAY);
  if (diffDays < 7) return relative.format(diffDays, 'day');
  if (diffDays < 30) return relative.format(Math.ceil(diffDays / 7), 'week');
  return relative.format(Math.ceil(diffDays / 30), 'month');
}
