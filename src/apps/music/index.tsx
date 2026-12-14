import { useEffect } from 'react';

import { audioEngine } from '@/apps/music/audio-engine';
import { FreePlayView } from '@/apps/music/components/free-play-view';
import { MusicalParameters } from '@/apps/music/components/musical-parameters';
import { NoteButtons } from '@/apps/music/components/note-buttons';
import { PianoRoll } from '@/apps/music/components/piano-roll';
import { SaveLoadButtons } from '@/apps/music/components/save-load-buttons';
import { TransportControls } from '@/apps/music/components/transport-controls';
import { UkuleleRoll } from '@/apps/music/components/ukulele-roll';
import { UndoRedoButtons } from '@/apps/music/components/undo-redo-buttons';
import { t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { AppHeader } from '@/components/app-header';
import { useDocumentMeta } from '@/hooks/use-document-meta';

/** Music improvisation: compose melody and chords in a piano roll, practise them on an ukulele roll, or play freely. */
export default function MusicApp() {
  useDocumentMeta({ title: t('title'), description: t('description') });
  const { isPracticeMode, isFreePlayMode } = useStore();

  // The song stays in the store for the session; playback and the AudioContext end with the app.
  useEffect(() => () => {
    audioEngine.dispose();
    useStore.setState({ isPlaying: false, currentBeat: 0 });
  }, []);

  return (
    <div className="app-surface flex flex-col bg-background pt-safe-top">
      <AppHeader title={t('title')} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 pb-safe-bottom">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
          <TransportControls />
          <MusicalParameters />
          <UndoRedoButtons />
          <SaveLoadButtons />
        </div>
        {isFreePlayMode ? (
          <FreePlayView />
        ) : isPracticeMode ? (
          <UkuleleRoll />
        ) : (
          <>
            <div className="rounded-lg border bg-card p-3">
              <NoteButtons />
            </div>
            <PianoRoll />
          </>
        )}
      </div>
    </div>
  );
}
