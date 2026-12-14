import { Redo2, Undo2 } from 'lucide-react';
import { useEffect } from 'react';

import { t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { Button } from '@/components/ui/button';

/** Undo/redo buttons plus the shortcuts ⌘Z, ⌘⇧Z and ⌘Y (Ctrl on Windows/Linux). */
export function UndoRedoButtons() {
  const undo = useStore((state) => state.undo);
  const redo = useStore((state) => state.redo);
  const canUndo = useStore((state) => state.canUndo());
  const canRedo = useStore((state) => state.canRedo());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        if (canUndo) undo();
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        e.preventDefault();
        if (canRedo) redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndo, canRedo, undo, redo]);

  return (
    <div className="flex items-center gap-1">
      <Button size="icon" variant="outline" onClick={undo} disabled={!canUndo} aria-label={t('undo')} title={`${t('undo')} (⌘Z)`}>
        <Undo2 />
      </Button>
      <Button size="icon" variant="outline" onClick={redo} disabled={!canRedo} aria-label={t('redo')} title={`${t('redo')} (⌘⇧Z)`}>
        <Redo2 />
      </Button>
    </div>
  );
}
