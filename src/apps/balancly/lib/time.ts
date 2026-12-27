import { locale } from '@/lib/i18n';

/** A run time as minutes:seconds with tenths, e.g. 1:05,3 in German and 1:05.3 in English. */
export function formatTime(seconds: number, inLocale = locale): string {
  // The tiny bonus keeps 65.3 from turning into 65.29999 and showing 1:05,2.
  const tenths = Math.floor(seconds * 10 + 1e-6);
  const rest = new Intl.NumberFormat(inLocale, {
    minimumIntegerDigits: 2,
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format((tenths % 600) / 10);
  return `${Math.floor(tenths / 600)}:${rest}`;
}
