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
/** 12 digits, not starting with 0/1, and the last digit must match the Verhoeff check digit. */
export const isValidAadhaar = (v: string) => /^[2-9]\d{11}$/.test(v) && verhoeffValid(v);

/**
 * Verhoeff checksum (used by UIDAI for Aadhaar). Catches every single-digit typo and every
 * swap of two neighbouring digits. It proves a number is *possible*, not that it was issued.
 */
const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function verhoeffValid(digits: string) {
  let c = 0;
  const rev = digits.split('').reverse();
  for (let i = 0; i < rev.length; i++) c = VERHOEFF_D[c][VERHOEFF_P[i % 8][Number(rev[i])]];
  return c === 0;
}

/** How an Aadhaar number is stored: only the last 4 digits are kept ("XXXXXXXX9012"). */
export const MASKED_AADHAAR = /^X{8}\d{4}$/;
export const maskAadhaar = (num: string) => `XXXXXXXX${num.slice(-4)}`;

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
