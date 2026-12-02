import type { Dict } from '../locales';

/** 690 → "11 соат 30 дақ" */
export function formatDuration(min: number, t: Dict): string {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (h === 0) return `${m} ${t.common.min}`;
  if (m === 0) return `${h} ${t.common.h}`;
  return `${h} ${t.common.h} ${m} ${t.common.min}`;
}

/** 75.4 → "1:15", 3725 → "1:02:05" */
export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const s = Math.floor(sec % 60);
  const m = Math.floor((sec / 60) % 60);
  const h = Math.floor(sec / 3600);
  const ss = String(s).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

export function formatPlays(n: number, lang: string): string {
  return new Intl.NumberFormat(lang === 'tg' ? 'ru' : lang, { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

/** Replace {key} placeholders. */
export function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

/** Lower-case and fold Tajik-specific letters so "қисса" matches "кисса", "ҳикоя" matches "хикоя" etc. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/ӣ/g, 'и')
    .replace(/ӯ/g, 'у')
    .replace(/қ/g, 'к')
    .replace(/ғ/g, 'г')
    .replace(/ҳ/g, 'х')
    .replace(/ҷ/g, 'ч')
    .replace(/[«»"“”’'.,:;!?()—–-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
