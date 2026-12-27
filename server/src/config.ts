import path from 'node:path';

const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  /**
   * Key for the one-way fingerprint of Aadhaar numbers (used only to block duplicate sign-ups;
   * the number itself is never stored). Changing it later breaks duplicate detection for
   * existing citizens, so set it once and keep it.
   */
  docHashSecret: process.env.DOC_HASH_SECRET ?? process.env.JWT_SECRET ?? 'dev-only-secret-change-me',
  dataDir: process.env.DATA_DIR ?? path.resolve(import.meta.dirname, '../data'),
  /**
   * Until an SMS provider is connected, OTPs are printed to the server console and returned
   * to the app (shown as "Demo OTP"). Set SMS_PROVIDER once real SMS sending is wired up.
   */
  devOtp: !process.env.SMS_PROVIDER,
  /**
   * Demo mode loads the sample citizens / requests and allows "reset demo".
   * On by default in development, off in production unless DEMO_MODE=true.
   */
  demoMode: process.env.DEMO_MODE ? process.env.DEMO_MODE === 'true' : !isProd,
  /** Mobile number of the first admin on a fresh server (the admin can then edit the officers in the app). */
  adminPhone: process.env.ADMIN_PHONE,
  otpTtlMs: 5 * 60 * 1000,
  otpResendMs: 30 * 1000,
  otpMaxAttempts: 5,
  tokenTtlSec: 30 * 24 * 60 * 60,
  registrationTtlSec: 30 * 60,
  maxUploadBytes: 5 * 1024 * 1024,
};
