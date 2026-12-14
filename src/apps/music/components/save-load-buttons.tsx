import { FolderOpen, Save } from 'lucide-react';
import { useRef, useState } from 'react';

import { t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Saves the song as MusicXML under the given name and loads .musicxml/.xml/.mxl files. */
export function SaveLoadButtons() {
  const { saveSong, loadSong, setSelectedNoteId, setSelectedChordId } = useStore();
  const [filename, setFilename] = useState('');
  const [status, setStatus] = useState<{ message: string; error: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const trimmedFilename = filename.trim();

  const handleSave = async () => {
    if (!trimmedFilename) return;
    try {
      await saveSong(trimmedFilename + '.musicxml');
      setStatus(null);
    } catch (error) {
      console.error('Save failed:', error);
      setStatus({ message: t('saveFailed'), error: true });
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const success = await loadSong(file);
    if (success) {
      setFilename(file.name.replace(/\.(musicxml|xml|mxl)$/i, ''));
      setStatus({ message: t('loaded', { name: file.name }), error: false });
    } else {
      setStatus({ message: t('loadFailed', { name: file.name }), error: true });
    }
    e.target.value = '';
  };

  // Typing a name must not delete the selected note with Backspace.
  const handleInputFocus = () => {
    setSelectedNoteId(null);
    setSelectedChordId(null);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input
        className="w-48"
        placeholder={t('songName')}
        aria-label={t('songName')}
        value={filename}
        onChange={(e) => setFilename(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
        onFocus={handleInputFocus}
      />
      <Button variant="outline" onClick={handleSave} disabled={!trimmedFilename}>
        <Save />
        {t('save')}
      </Button>
      <input ref={fileInputRef} type="file" accept=".musicxml,.xml,.mxl" className="hidden" onChange={handleFileChange} />
      <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
        <FolderOpen />
        {t('load')}
      </Button>
      {status && (
        <span role="status" className={status.error ? 'text-sm text-destructive' : 'text-sm text-muted-foreground'}>
          {status.message}
        </span>
      )}
    </div>
  );
}
