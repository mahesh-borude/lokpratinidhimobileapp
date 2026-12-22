import { randomInt } from 'node:crypto';

import type { Context, MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { sign, verify } from 'hono/jwt';

import type { Staff } from '@/types';

import { config } from './config.ts';
import { Otps, StaffDir } from './db.ts';

export type AuthUser = { role: 'citizen'; phone: string } | { role: 'admin' | 'operator'; staff: Staff };

export type Env = { Variables: { user: AuthUser | null } };

type TokenPayload =
  | { purpose: 'session'; role: 'citizen'; sub: string; exp: number }
  | { purpose: 'session'; role: 'staff'; sub: string; exp: number }
  | { purpose: 'register'; sub: string; exp: number };

const now = () => Math.floor(Date.now() / 1000);

export const fail = (status: 400 | 401 | 403 | 404 | 409 | 429, code: string): never => {
  throw new HTTPException(status, { message: code });
};

export const sessionToken = (role: 'citizen' | 'staff', sub: string) =>
  sign({ purpose: 'session', role, sub, exp: now() + config.tokenTtlSec }, config.jwtSecret, 'HS256');

/** Short-lived token proving the phone was verified by OTP, used to finish registration. */
export const registrationToken = (phone: string) =>
  sign({ purpose: 'register', sub: phone, exp: now() + config.registrationTtlSec }, config.jwtSecret, 'HS256');

async function decode(c: Context): Promise<TokenPayload | null> {
  const header = c.req.header('Authorization');
  if (!header?.startsWith('Bearer ')) return null;
  try {
    return (await verify(header.slice(7), config.jwtSecret, 'HS256')) as TokenPayload;
  } catch {
    return fail(401, 'unauthorized');
  }
}

/** Reads the session token (if any) into c.get('user'). Never rejects a request without a token. */
export const readUser: MiddlewareHandler<Env> = async (c, next) => {
  const p = await decode(c);
  let user: AuthUser | null = null;
  if (p?.purpose === 'session') {
    if (p.role === 'citizen') user = { role: 'citizen', phone: p.sub };
    else {
      const staff = StaffDir.get(p.sub);
      if (!staff) fail(401, 'unauthorized');
      user = { role: staff!.role, staff: staff! };
    }
  }
  c.set('user', user);
  await next();
};

export function requireUser(c: Context<Env>): AuthUser {
  return c.get('user') ?? fail(401, 'unauthorized');
}

export function requireCitizen(c: Context<Env>): string {
  const u = requireUser(c);
  return u.role === 'citizen' ? u.phone : fail(403, 'forbidden');
}

export function requireStaff(c: Context<Env>): Staff {
  const u = requireUser(c);
  return u.role === 'citizen' ? fail(403, 'forbidden') : u.staff;
}

export function requireAdmin(c: Context<Env>): Staff {
  const s = requireStaff(c);
  return s.role === 'admin' ? s : fail(403, 'forbidden');
}

/** Phone from a registration token (sign-up in progress) or from a citizen session. */
export async function verifiedPhone(c: Context<Env>): Promise<string | null> {
  const user = c.get('user');
  if (user?.role === 'citizen') return user.phone;
  const p = await decode(c);
  return p?.purpose === 'register' ? p.sub : null;
}

/* ---------- OTP ---------- */

export type OtpKind = 'citizen' | 'staff';

export async function issueOtp(phone: string, kind: OtpKind) {
  const existing = Otps.get(phone, kind);
  if (existing && Date.now() - existing.sent_at < config.otpResendMs) fail(429, 'rate_limited');
  const code = String(randomInt(1000, 10000));
  Otps.put(phone, kind, code, Date.now() + config.otpTtlMs);
  await sendOtpSms(phone, code);
  return code;
}

export function checkOtp(phone: string, kind: OtpKind, code: string) {
  const row = Otps.get(phone, kind);
  if (!row) return fail(400, 'invalid_otp');
  if (row.expires_at < Date.now()) return fail(400, 'otp_expired');
  if (row.attempts >= config.otpMaxAttempts) return fail(429, 'too_many_attempts');
  if (row.code !== code) {
    Otps.bumpAttempts(phone, kind);
    return fail(400, 'invalid_otp');
  }
  Otps.delete(phone, kind);
}

/**
 * TODO: connect an SMS provider (MSG91 / Twilio / AWS SNS) here and set SMS_PROVIDER.
 * Until then the code is printed to the console and returned to the app in dev mode.
 */
async function sendOtpSms(phone: string, code: string) {
  console.log(`[otp] ${phone} → ${code}`);
}
