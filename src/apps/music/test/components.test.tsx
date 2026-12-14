import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MusicalParameters } from '@/apps/music/components/musical-parameters';
import { NoteButtons } from '@/apps/music/components/note-buttons';
import { TransportControls } from '@/apps/music/components/transport-controls';
import { t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';

vi.mock('@/apps/music/audio-engine', () => ({
  audioEngine: {
    initialize: vi.fn().mockResolvedValue(undefined),
    playNote: vi.fn(),
    playChord: vi.fn(),
    startPlayback: vi.fn(),
    startPlaybackWithoutAudio: vi.fn(),
    stopPlayback: vi.fn(),
    rewind: vi.fn(),
  },
}));

const initialState = useStore.getState();

describe('UI Components', () => {
  beforeEach(() => {
    useStore.setState(initialState, true);
    vi.clearAllMocks();
  });

  describe('TransportControls', () => {
    it('renders play and rewind buttons', () => {
      render(<TransportControls />);
      expect(screen.getByRole('button', { name: t('play') })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: t('rewind') })).toBeInTheDocument();
    });

    it('starts playback and turns play into stop', async () => {
      render(<TransportControls />);
      fireEvent.click(screen.getByRole('button', { name: t('play') }));
      await vi.waitFor(() => expect(useStore.getState().isPlaying).toBe(true));
      expect(screen.getByRole('button', { name: t('stop') })).toBeInTheDocument();
    });

    it('resets the position on rewind', () => {
      useStore.setState({ currentBeat: 3, cursorPosition: 3 });
      render(<TransportControls />);
      fireEvent.click(screen.getByRole('button', { name: t('rewind') }));
      expect(useStore.getState().currentBeat).toBe(0);
      expect(useStore.getState().cursorPosition).toBe(0);
    });

    it('switches between editor, practice and free play', () => {
      render(<TransportControls />);
      fireEvent.click(screen.getByRole('radio', { name: t('modePractice') }));
      expect(useStore.getState().isPracticeMode).toBe(true);
      fireEvent.click(screen.getByRole('radio', { name: t('modeFreePlay') }));
      expect(useStore.getState()).toMatchObject({ isPracticeMode: false, isFreePlayMode: true });
      fireEvent.click(screen.getByRole('radio', { name: t('modeEditor') }));
      expect(useStore.getState()).toMatchObject({ isPracticeMode: false, isFreePlayMode: false });
    });
  });

  describe('MusicalParameters', () => {
    it('shows tempo, beats and key', () => {
      render(<MusicalParameters />);
      expect(screen.getByLabelText(t('tempo'))).toHaveValue(120);
      expect(screen.getByLabelText(t('beats'))).toHaveValue(4);
      expect(screen.getByRole('combobox', { name: t('key') })).toHaveTextContent(t('keyName', { root: 'C' }));
    });

    it('updates tempo and beats per measure', () => {
      render(<MusicalParameters />);
      fireEvent.change(screen.getByLabelText(t('tempo')), { target: { value: '140' } });
      fireEvent.change(screen.getByLabelText(t('beats')), { target: { value: '3' } });
      expect(useStore.getState().song.tempo).toBe(140);
      expect(useStore.getState().song.meter.beatsPerMeasure).toBe(3);
    });

    it('ignores an emptied number field', () => {
      render(<MusicalParameters />);
      fireEvent.change(screen.getByLabelText(t('tempo')), { target: { value: '' } });
      expect(useStore.getState().song.tempo).toBe(120);
    });
  });

  describe('NoteButtons', () => {
    it('renders the notes of the current key', () => {
      render(<NoteButtons />);
      for (const note of ['C', 'D', 'E', 'F', 'G', 'A', 'B']) {
        expect(screen.getByRole('button', { name: note })).toBeInTheDocument();
      }
    });

    it('shows all 12 notes in chromatic mode', () => {
      render(<NoteButtons />);
      fireEvent.click(screen.getByRole('switch'));
      expect(useStore.getState().isChromatic).toBe(true);
      for (const note of ['C#', 'D#', 'F#', 'G#', 'A#']) {
        expect(screen.getByRole('button', { name: note })).toBeInTheDocument();
      }
    });

    it('adds a note when a note button is clicked', async () => {
      render(<NoteButtons />);
      fireEvent.click(screen.getByRole('button', { name: 'C' }));
      await vi.waitFor(() => expect(useStore.getState().song.notes).toHaveLength(1));
      expect(useStore.getState().song.notes[0].pitch).toBe('C4');
    });

    it('adds a chord when a chord button is clicked', async () => {
      render(<NoteButtons />);
      fireEvent.click(screen.getByRole('button', { name: /^IV/ }));
      await vi.waitFor(() => expect(useStore.getState().song.chords).toHaveLength(1));
      expect(useStore.getState().song.chords[0].roman).toBe('IV');
    });

    it('combines durations and adds notes with that length', async () => {
      render(<NoteButtons />);
      fireEvent.click(screen.getByRole('button', { name: '1/2' }));
      expect(useStore.getState().selectedDuration).toBe(1.5);
      expect(screen.getByRole('button', { name: '1/2' })).toHaveAttribute('aria-pressed', 'true');
      fireEvent.click(screen.getByRole('button', { name: '1' }));
      expect(useStore.getState().selectedDuration).toBe(0.5);
      fireEvent.click(screen.getByRole('button', { name: 'E' }));
      await vi.waitFor(() => expect(useStore.getState().song.notes[0]?.duration).toBe(0.5));
    });

    it('follows key changes', () => {
      render(<NoteButtons />);
      act(() => useStore.getState().setKey('G Major'));
      expect(screen.getByRole('button', { name: 'F#' })).toBeInTheDocument();
    });
  });
});
