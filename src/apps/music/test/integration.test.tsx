import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MusicApp from '@/apps/music';
import { audioEngine } from '@/apps/music/audio-engine';
import { keyName, t } from '@/apps/music/lib/i18n';
import { useStore } from '@/apps/music/store';
import { MAJOR_SCALES } from '@/apps/music/types';
import { ThemeProvider } from '@/components/theme-provider';

vi.mock('@/apps/music/audio-engine', () => ({
  audioEngine: {
    initialize: vi.fn().mockResolvedValue(undefined),
    playNote: vi.fn(),
    playChord: vi.fn(),
    startPlayback: vi.fn(),
    startPlaybackWithoutAudio: vi.fn(),
    stopPlayback: vi.fn(),
    rewind: vi.fn(),
    dispose: vi.fn(),
  },
}));

const initialState = useStore.getState();

const renderApp = () =>
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={['/music']}>
        <MusicApp />
      </MemoryRouter>
    </ThemeProvider>
  );

describe('Music app', () => {
  beforeEach(() => {
    useStore.setState(initialState, true);
    vi.clearAllMocks();
  });

  it('creates a melody with the note buttons', async () => {
    renderApp();
    for (const note of ['C', 'E', 'G']) fireEvent.click(screen.getByRole('button', { name: note }));
    await vi.waitFor(() => expect(useStore.getState().song.notes).toHaveLength(3));
    expect(useStore.getState().song.notes.map((n) => n.startTime)).toEqual([0, 1, 2]);
  });

  it('transposes existing notes when the key changes', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'C' }));
    await vi.waitFor(() => expect(useStore.getState().song.notes[0]?.pitch).toBe('C4'));
    act(() => useStore.getState().setKey('G Major'));
    expect(useStore.getState().song.notes[0].pitch).toBe('G4');
    expect(screen.getByText(t('notesIn', { key: keyName('G Major') }))).toBeInTheDocument();
  });

  it('starts playback and rewinds', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: t('play') }));
    await vi.waitFor(() => expect(useStore.getState().isPlaying).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: t('rewind') }));
    expect(useStore.getState()).toMatchObject({ isPlaying: false, currentBeat: 0 });
  });

  it('deletes the selected note with Backspace, but not while typing', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('button', { name: 'C' }));
    await vi.waitFor(() => expect(useStore.getState().song.notes).toHaveLength(1));
    fireEvent.keyDown(screen.getByLabelText(t('tempo')), { key: 'Backspace' });
    expect(useStore.getState().song.notes).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'Backspace' });
    expect(useStore.getState().song.notes).toHaveLength(0);
  });

  it('shows the ukulele roll in practice mode and the free play grid', () => {
    renderApp();
    fireEvent.click(screen.getByRole('radio', { name: t('modeFreePlay') }));
    expect(document.querySelectorAll('[data-pitch]')).toHaveLength(96);
    fireEvent.click(screen.getByRole('radio', { name: t('modePractice') }));
    expect(screen.queryByRole('button', { name: 'C' })).not.toBeInTheDocument();
  });

  it('offers all 12 major keys', () => {
    expect(Object.keys(MAJOR_SCALES)).toHaveLength(12);
  });

  it('stops audio and playback when the app unmounts', () => {
    const { unmount } = renderApp();
    useStore.setState({ isPlaying: true, currentBeat: 5 });
    unmount();
    expect(audioEngine.dispose).toHaveBeenCalledOnce();
    expect(useStore.getState()).toMatchObject({ isPlaying: false, currentBeat: 0 });
  });
});
