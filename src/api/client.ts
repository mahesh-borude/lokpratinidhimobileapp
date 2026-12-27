import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { StringKey } from '@/i18n';

/**
 * Where the API server (../server) runs.
 * - Set EXPO_PUBLIC_API_URL for a deployed server, e.g. https://api.example.com
 * - In development it defaults to the same computer that serves the app, port 4000,
 *   so a phone running Expo Go reaches it over Wi-Fi automatically.
 */
function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const host = devHost ?? (Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hostname : 'localhost');
  return `http://${host}:4000`;
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}

export async function api<T>(
  path: string,
  opts: { method?: 'GET' | 'POST' | 'PUT' | 'PATCH'; body?: unknown; token?: string | null } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method: opts.method ?? (opts.body ? 'POST' : 'GET'),
      headers: {
        ...(opts.body ? { 'Content-Type': 'application/json' } : null),
        ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : null),
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
  } catch {
    throw new ApiError('network', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError((data as { error?: string }).error ?? 'server_error', res.status);
  return data as T;
}

/** Upload a local image (from the image picker) and return its server path, e.g. /uploads/abc.jpg */
export async function uploadImage(uri: string, token: string): Promise<string> {
  if (uri.startsWith('/uploads/')) return uri; // already on the server
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    form.append('file', blob, `photo.${blob.type.split('/')[1] ?? 'jpg'}`);
  } else {
    // Expo's fetch does not accept React Native's { uri, name, type } form parts;
    // an expo-file-system File is a Blob it can read and send.
    const file = new File(uri);
    form.append('file', file as unknown as Blob, file.name);
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}/uploads`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
  } catch {
    throw new ApiError('network', 0);
  }
  const data = (await res.json().catch(() => ({}))) as { path?: string; error?: string };
  if (!res.ok || !data.path) throw new ApiError(data.error ?? 'upload_failed', res.status);
  return data.path;
}

/** Server paths (/uploads/…) → full URL; local file URIs pass through. */
export const fileUrl = (p: string) => (p.startsWith('/uploads/') ? API_URL + p : p);

/** Translation key for an API error, to show the user. */
export function errorKey(e: unknown): StringKey {
  const code = e instanceof ApiError ? e.code : 'server_error';
  const map: Record<string, StringKey> = {
    network: 'errNetwork',
    invalid_otp: 'invalidOtp',
    otp_expired: 'errOtpExpired',
    too_many_attempts: 'errTooManyAttempts',
    rate_limited: 'errRateLimited',
    staff_not_found: 'staffNotFound',
    reason_required: 'rejectReasonRequired',
    bad_transition: 'errBadTransition',
    unauthorized: 'errSession',
    forbidden: 'notYourQueue',
    validation: 'errValidation',
    phone_taken: 'errPhoneTaken',
    doc_taken: 'errDocTaken',
    invalid_aadhaar: 'invalidAadhaar',
    open_request_exists: 'openRequestNote',
  };
  return map[code] ?? 'errGeneric';
}
