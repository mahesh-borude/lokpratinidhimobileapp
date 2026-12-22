import { useCallback } from 'react';

import { useAppStore } from '@/store/useAppStore';
import type { Lang, Localized } from '@/types';

import { STRINGS, type StringKey } from './strings';

const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

/** Format an ISO date as DD/MM/YYYY (Devanagari digits for mr/hi). */
export function formatDate(iso: string, lang: Lang) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  const s = `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  return lang === 'en' ? s : toLocalDigits(s, lang);
}

export function toLocalDigits(s: string, lang: Lang) {
  if (lang === 'en') return s;
  return s.replace(/[0-9]/g, (c) => DEVANAGARI_DIGITS[Number(c)]);
}

/**
 * Translation hook.
 *   const { t, tl, lang } = useT();
 *   t('newRequest')          -> UI string
 *   tl(service.title)        -> pick the current language from a Localized object
 */
export function useT() {
  const lang = useAppStore((s) => s.lang);
  const t = useCallback((key: StringKey) => STRINGS[lang][key] ?? STRINGS.mr[key], [lang]);
  const tl = useCallback((v: Localized) => v[lang] ?? v.mr, [lang]);
  return { t, tl, lang };
}

export type { StringKey };
