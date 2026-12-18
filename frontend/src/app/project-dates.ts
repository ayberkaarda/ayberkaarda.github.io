import { LOCALE, type Lang } from './i18n';
import type { Project } from './projects.service';

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** The value itself when it is a real calendar day written as YYYY-MM-DD, otherwise null. */
export function isoDay(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const m = ISO_DAY.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const date = new Date(Date.UTC(y, mo, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo && date.getUTCDate() === d
    ? value
    : null;
}

/** Days are calendar dates, so they are built and formatted in UTC to avoid any shift. */
function toDate(day: string): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

const formats = new Map<string, Intl.DateTimeFormat>();

function format(lang: Lang, kind: 'month' | 'day'): Intl.DateTimeFormat {
  const key = `${lang}|${kind}`;
  let f = formats.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(LOCALE[lang], {
      ...(kind === 'month' ? { month: 'short' } : { day: 'numeric', month: 'long' }),
      year: 'numeric',
      timeZone: 'UTC',
    });
    formats.set(key, f);
  }
  return f;
}

/**
 * Compact build period from the first to the last commit, in the page language:
 * "Dec 2026" within one month, "Oct – Dec 2026" within one year, "May 2025 – Oct 2026"
 * across years. Spaces are made non-breaking and a word joiner follows the dash, so a
 * period never splits over two lines.
 * Falls back to the year, or '' when the project has neither.
 */
export function periodOf(p: Project, lang: Lang): string {
  const start = p.startedOn ?? p.updatedOn;
  const end = p.updatedOn ?? p.startedOn;
  if (!start || !end) return p.year ? String(p.year) : '';
  return format(lang, 'month')
    .formatRange(toDate(start), toDate(end))
    .replace(/\u2009/g, '\u202f')
    .replace(/ /g, '\u00a0')
    .replace(/\u2013/g, '\u2013\u2060');
}

/** Full day in the page language, e.g. "15 October 2026" or "15. Oktober 2026". */
export function formatDay(day: string, lang: Lang): string {
  return format(lang, 'day').format(toDate(day));
}
