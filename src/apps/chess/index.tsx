import { Route, Routes } from 'react-router';

import { ChapterSelection } from '@/apps/chess/components/chapter-selection';
import { HomePage } from '@/apps/chess/components/home-page';
import { StudySession } from '@/apps/chess/components/study-session';
import { useDocumentMeta } from '@/hooks/use-document-meta';
import { t } from '@/apps/chess/lib/i18n';

/** Chess opening trainer: import PGN repertoires and drill each line with spaced repetition (SM-2). */
export default function ChessApp() {
  useDocumentMeta({ title: t('title'), description: t('description') });
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="repertoire/:repertoireId" element={<ChapterSelection />} />
      <Route path="repertoire/:repertoireId/chapter/:chapterId" element={<StudySession />} />
    </Routes>
  );
}
