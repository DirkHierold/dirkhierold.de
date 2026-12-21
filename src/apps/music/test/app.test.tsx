import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MusicApp from '@/apps/music';
import { t } from '@/apps/music/lib/i18n';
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
  setBars: vi.fn(),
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

  it('switches the melody between the instrument and the matrix', async () => {
    useMusic.setState({ tab: 'melody', instrument: 'guitar', melodyLayout: 'instrument' });
    renderApp();
    expect(await screen.findAllByRole('button', { name: new RegExp(t('fret', { n: 6 })) })).toHaveLength(6);
    fireEvent.click(screen.getByRole('radio', { name: t('layoutMatrix') }));
    expect(useMusic.getState().melodyLayout).toBe('matrix');
    expect(screen.getAllByRole('button', { name: /^C\d$/ }).length).toBeGreaterThan(0);
  });

  it('plays the drums of the rhythm track', async () => {
    useMusic.setState({ tab: 'rhythm' });
    renderApp();
    keyboardClick(await screen.findByRole('button', { name: t('snare') }));
    expect(engine.hit).toHaveBeenCalledWith('snare');
  });
});
