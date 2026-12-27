/** 割合は、分かりやすいよう10%刻みで見せる */
export const toTens = (percent: number) => Math.round(percent / 10) * 10;

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** 例：2026.12.25 */
export function formatDate(iso: string): string {
  return formatDateTime(iso).split(' ')[0];
}

const DAY = new Intl.DateTimeFormat('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' });
const TIME = new Intl.DateTimeFormat('ja-JP', { hour: 'numeric', minute: '2-digit', hour12: false });

/** 例：2026年12月25日(金) */
export function formatDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : DAY.format(d);
}

/** 例：9:05 */
export function formatTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : TIME.format(d);
}

/** 例：12/25 */
export function formatMonthDay(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : `${d.getMonth() + 1}/${d.getDate()}`;
}

/** 今日から数えて何日前か。時刻ではなく、日付が変わった回数で数える */
export function daysAgo(iso: string): number {
  const d = new Date(iso);
  const now = new Date();
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((day(now) - day(d)) / 86400000);
}

const SHORT_LENGTH = 60;

/** 長い文章のいきものを、記録や見出しの中で呼ぶための短い名前。書き出しの1行だけを使う */
export function shortName(name: string): string {
  const text = name.trim();
  const line = text.split('\n', 1)[0].trimEnd();
  const chars = Array.from(line);
  if (chars.length > SHORT_LENGTH) return `${chars.slice(0, SHORT_LENGTH).join('')}…`;
  return line === text ? line : `${line}…`;
}

/** 詳細で、見出しではなく文章として見せたほうが読みやすい長さか */
export function isLongText(name: string): boolean {
  return name.includes('\n') || Array.from(name).length > SHORT_LENGTH;
}
