import type { DocType } from '@/types';

/** "14/06/1988" → "1988-06-14", or null if not a real past date. */
export function parseDob(input: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(input);
  if (!m) return null;
  const [, dd, mm, yyyy] = m;
  const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd));
  if (d.getFullYear() !== Number(yyyy) || d.getMonth() !== Number(mm) - 1 || d.getDate() !== Number(dd)) return null;
  if (d > new Date() || Number(yyyy) < 1900) return null;
  return `${yyyy}-${mm}-${dd}`;
}

/** "1988-06-14" → "14/06/1988" */
export function formatDob(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Auto-insert slashes while typing a DD/MM/YYYY date. */
export function maskDobInput(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function ageFromDob(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

export const ADULT_AGE = 18;

export const docTypeForAge = (age: number): DocType => (age >= ADULT_AGE ? 'voter' : 'aadhaar');

export const isValidEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
export const isValidVoterId = (v: string) => /^[A-Z]{3}\d{7}$/.test(v);
export const isValidAadhaar = (v: string) => /^[2-9]\d{11}$/.test(v);

/** "123456789012" → "1234 5678 9012" */
export const formatAadhaarInput = (raw: string) =>
  raw
    .replace(/\D/g, '')
    .slice(0, 12)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

/** Show only the last 4 characters of an id document. */
export function maskDoc(docType: DocType, num: string) {
  if (docType === 'aadhaar') return `XXXX XXXX ${num.slice(-4)}`;
  return `${num.slice(0, 3)}XXX${num.slice(-4)}`;
}
