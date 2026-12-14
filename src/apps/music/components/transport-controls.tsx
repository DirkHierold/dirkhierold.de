import { Play, SkipBack, Square } from 'lucide-react';

import { audioEngine } from '@/apps/music/audio-engine';
import { t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { Button } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const MODES = ['editor', 'practice', 'free-play'] as const;
type Mode = (typeof MODES)[number];
const isMode = (value: string): value is Mode => (MODES as readonly string[]).includes(value);
const MODE_LABELS = { editor: t('modeEditor'), practice: t('modePractice'), 'free-play': t('modeFreePlay') } satisfies Record<Mode, string>;

/** Play/stop, rewind and the switch between editor, practice (ukulele roll) and free play. */
export function TransportControls() {
  const { isPlaying, setIsPlaying, setCurrentBeat, setCursorPosition, cursorPosition, song, isPracticeMode, setIsPracticeMode, isFreePlayMode, setIsFreePlayMode } = useStore();

  const handlePlay = async () => {
    if (!isPlaying) {
      await audioEngine.initialize();
      setIsPlaying(true);

      // Calculate the end position of the song
      const noteEndPosition = song.notes.length > 0
        ? Math.max(...song.notes.map(note => note.startTime + note.duration))
        : 0;
      const chordEndPosition = song.chords.length > 0
        ? Math.max(...song.chords.map(chord => chord.startTime + chord.duration))
        : 0;
      const songEndPosition = Math.max(noteEndPosition, chordEndPosition);

      // Determine start position based on cursor location
      let startPosition = cursorPosition;

      // If cursor is at the end (or very close to it), start from beginning
      if (Math.abs(cursorPosition - songEndPosition) < 0.1) {
        startPosition = 0;
        setCursorPosition(0);
      }

      // Initialize currentBeat to the start position to avoid visual jump
      setCurrentBeat(startPosition);

      if (isPracticeMode) {
        // In practice mode, only start the beat counter without audio
        audioEngine.startPlaybackWithoutAudio(
          song.tempo,
          (beat) => {
            setCurrentBeat(beat);
          },
          () => {
            setIsPlaying(false);
            setCurrentBeat(0);
            setCursorPosition(songEndPosition);
          },
          startPosition
        );
      } else {
        // Normal editor mode with audio
        audioEngine.startPlayback(
          song.notes,
          song.chords,
          song.key,
          song.tempo,
          (beat) => setCurrentBeat(beat),
          (endPosition) => {
            setIsPlaying(false);
            setCurrentBeat(0);
            // Position cursor after the last note
            setCursorPosition(endPosition || 0);
          },
          startPosition
        );
      }
    } else {
      audioEngine.stopPlayback();
      setIsPlaying(false);
      setCurrentBeat(0);
      setCursorPosition(cursorPosition);
    }
  };

  const handleRewind = () => {
    audioEngine.stopPlayback();
    audioEngine.rewind();
    setIsPlaying(false);
    setCurrentBeat(0);
    setCursorPosition(0);
  };

  const mode: Mode = isFreePlayMode ? 'free-play' : isPracticeMode ? 'practice' : 'editor';

  const handleModeChange = (value: string) => {
    if (!isMode(value) || value === mode) return;
    if (isPlaying) {
      audioEngine.stopPlayback();
      setIsPlaying(false);
      setCurrentBeat(0);
    }
    setIsPracticeMode(value === 'practice');
    setIsFreePlayMode(value === 'free-play');
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="icon"
        variant={isPlaying ? 'destructive' : 'default'}
        onClick={handlePlay}
        aria-label={isPlaying ? t('stop') : t('play')}
      >
        {isPlaying ? <Square /> : <Play />}
      </Button>
      <Button size="icon" variant="outline" onClick={handleRewind} aria-label={t('rewind')}>
        <SkipBack />
      </Button>
      <ToggleGroup type="single" variant="outline" value={mode} onValueChange={handleModeChange} aria-label={t('mode')}>
        {MODES.map((value) => (
          <ToggleGroupItem key={value} value={value} className="px-3">
            {MODE_LABELS[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
