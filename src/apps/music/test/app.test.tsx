import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MusicApp from '@/apps/music';
import { t } from '@/apps/music/lib/i18n';
import { t as siteT } from '@/lib/messages';
import { useMusic } from '@/apps/music/store';
import { ThemeProvider } from '@/components/theme-provider';

const engine = vi.hoisted(() => ({
  position: vi.fn((): number | null => null),
  play: vi.fn(async () => undefined),
  stop: vi.fn(),
  chordOn: vi.fn(),
  chordOff: vi.fn(),
  noteOn: vi.fn(),
  noteOff: vi.fn(),
  hit: vi.fn(),
  skipNext: vi.fn(),
  preload: vi.fn(),
  setTempo: vi.fn(),
  setLength: vi.fn(),
  setVolume: vi.fn(),
  dispose: vi.fn(),
}));

vi.mock('@/apps/music/lib/engine', () => ({
  LoopEngine: class {
    constructor() {
      return engine;
    }
  },
}));

const initial = useMusic.getState();
const renderApp = () => render(<ThemeProvider><MemoryRouter><MusicApp /></MemoryRouter></ThemeProvider>);
const keyboardClick = (element: HTMLElement) => fireEvent.click(element, { detail: 0 });

describe('Music looper', () => {
  beforeEach(() => {
    useMusic.setState(initial, true);
    vi.clearAllMocks();
  });

  it('plays the chord of a pad and lights its notes in the melody', async () => {
    renderApp();
    keyboardClick(await screen.findByRole('button', { name: `F ${t('major')}` }));
    expect(engine.chordOn).toHaveBeenCalledWith(0);
    fireEvent.mouseDown(screen.getByRole('radio', { name: t('melody') }));
    fireEvent.click(screen.getByRole('radio', { name: t('melody') }));
    expect(useMusic.getState().tab).toBe('melody');
    expect(screen.getByText(t('fits', { chord: 'F' }))).toBeInTheDocument();
  });

  it('records a chord on the beat while the loop runs', async () => {
    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: t('record') }));
    expect(engine.play).toHaveBeenCalledWith(90, true);
    expect(useMusic.getState().isRecording).toBe(true);

    engine.position.mockReturnValue(7.6);
    keyboardClick(screen.getByRole('button', { name: `Am ${t('minor')}` }));
    expect(useMusic.getState().loop.chords).toEqual([{ step: 8, chord: 4, take: 2 }]);
    expect(engine.skipNext).toHaveBeenCalledWith('chords', 8, 4);
  });

  it('plays the melody on a keyboard of three octaves in the key, every note once', async () => {
    useMusic.setState({ tab: 'melody', instrument: 'guitar' });
    renderApp();
    const keys = await screen.findAllByRole('button', { name: /^[A-H](is|es|#|b)?\d$/ });
    const names = keys.map((key) => key.getAttribute('aria-label'));
    expect(names).toHaveLength(36);
    expect(new Set(names).size).toBe(36);
    keyboardClick(screen.getByRole('button', { name: 'C4' }));
    expect(engine.noteOn).toHaveBeenCalledWith('guitar', 60);
  });

  it('sets time signature, tempo and volume in the settings', async () => {
    renderApp();
    fireEvent.click(await screen.findByRole('button', { name: t('openSettings') }));
    fireEvent.click(await screen.findByRole('radio', { name: '3/4' }));
    expect(useMusic.getState().loop.meter).toBe('3/4');
    expect(screen.getByText(t('tempo', { n: 90 }))).toBeInTheDocument();
    expect(screen.getAllByRole('slider')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: `${t('mute')}: ${t('melody')}` }));
    expect(useMusic.getState().muted.melody).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: siteT('back') }));
    expect(await screen.findByRole('button', { name: t('record') })).toBeInTheDocument();
  });

  it('plays the drums of the rhythm track', async () => {
    useMusic.setState({ tab: 'rhythm' });
    renderApp();
    keyboardClick(await screen.findByRole('button', { name: t('snare') }));
    expect(engine.hit).toHaveBeenCalledWith('snare');
  });
});
