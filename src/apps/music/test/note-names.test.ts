import { afterEach, describe, expect, it, vi } from 'vitest';

async function load(browserLanguage: string) {
  vi.resetModules();
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue([browserLanguage]);
  return import('@/apps/music/lib/i18n');
}

describe('note names', () => {
  afterEach(() => vi.restoreAllMocks());

  it('are German for a German browser', async () => {
    const { displayNote, keyName } = await load('de-DE');
    expect(['C', 'C#', 'F#4', 'A#', 'B', 'B4', 'Bb', 'Bb3', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'].map(displayNote)).toEqual(
      ['C', 'Cis', 'Fis4', 'Ais', 'H', 'H4', 'B', 'B3', 'Es', 'As', 'Des', 'Ges', 'Ces'],
    );
    expect(keyName('B Major')).toBe('H-Dur');
    expect(keyName('Bb Major')).toBe('B-Dur');
  });

  it('are international for every other browser', async () => {
    const { displayNote, keyName } = await load('en-US');
    const ids = ['C', 'C#', 'F#4', 'B4', 'Bb3', 'Eb', 'Ab', 'Cb'];
    expect(ids.map(displayNote)).toEqual(ids);
    expect(keyName('Bb Major')).toBe('Bb Major');
  });
});
