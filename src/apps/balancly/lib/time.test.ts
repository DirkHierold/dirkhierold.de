import { expect, it } from 'vitest';

import { formatTime } from '@/apps/balancly/lib/time';

it('shows minutes, seconds and tenths in the language of the page', () => {
  expect(formatTime(0, 'de-DE')).toBe('0:00,0');
  expect(formatTime(65.3, 'de-DE')).toBe('1:05,3');
  expect(formatTime(65.39, 'en-US')).toBe('1:05.3');
  expect(formatTime(600, 'en-US')).toBe('10:00.0');
});
