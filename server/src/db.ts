import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { SEED_CITIZENS, SEED_EMERGENCIES, SEED_REQUESTS } from '@/data/seed';
import { STAFF } from '@/data/staff';
import type { Citizen, EmergencyRequest, ServiceRequest, Staff } from '@/types';

import { config } from './config.ts';

/**
 * SQLite storage (built into Node 22, no extra install).
 * Each record is stored as JSON, with the columns we filter on pulled out and indexed.
 */

mkdirSync(config.dataDir, { recursive: true });
export const UPLOAD_DIR = path.join(config.dataDir, 'uploads');
mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new DatabaseSync(path.join(config.dataDir, 'lokpratinidhi.db'));

db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS citizens (
    phone TEXT PRIMARY KEY,
    data  TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS requests (
    id            TEXT PRIMARY KEY,
    citizen_phone TEXT NOT NULL,
    assigned_to   TEXT NOT NULL,
    created_at    TEXT NOT NULL,
    data          TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS requests_citizen ON requests(citizen_phone);
  CREATE INDEX IF NOT EXISTS requests_assigned ON requests(assigned_to);
  CREATE TABLE IF NOT EXISTS emergencies (
    id            TEXT PRIMARY KEY,
    citizen_phone TEXT,
    created_at    TEXT NOT NULL,
    data          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS staff (
    id    TEXT PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    data  TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS otps (
    phone      TEXT NOT NULL,
    kind       TEXT NOT NULL,
    code       TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    sent_at    INTEGER NOT NULL,
    attempts   INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (phone, kind)
  );
`);

const parse = <T>(row: unknown) => JSON.parse((row as { data: string }).data) as T;

const nextNumber = (ids: string[], base: number) =>
  ids.reduce((max, id) => Math.max(max, Number(id.split('-').pop()) || 0), base) + 1;

/* ---------- Citizens ---------- */

export const Citizens = {
  get(phone: string): Citizen | undefined {
    const row = db.prepare('SELECT data FROM citizens WHERE phone = ?').get(phone);
    return row ? parse<Citizen>(row) : undefined;
  },
  save(c: Citizen) {
    db.prepare('INSERT INTO citizens (phone, data) VALUES (?, ?) ON CONFLICT(phone) DO UPDATE SET data = excluded.data').run(
      c.phone,
      JSON.stringify(c),
    );
  },
};

/* ---------- Staff (admin + area officers) ---------- */

export const StaffDir = {
  list(): Staff[] {
    // rowid = insertion order = the order of the posts in src/data/staff.ts (admin first).
    return db.prepare('SELECT data FROM staff ORDER BY rowid').all().map(parse<Staff>);
  },
  get(id: string): Staff | undefined {
    const row = db.prepare('SELECT data FROM staff WHERE id = ?').get(id);
    return row ? parse<Staff>(row) : undefined;
  },
  byPhone(phone: string): Staff | undefined {
    const row = db.prepare('SELECT data FROM staff WHERE phone = ?').get(phone);
    return row ? parse<Staff>(row) : undefined;
  },
  save(s: Staff) {
    db.prepare('INSERT INTO staff (id, phone, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET phone = excluded.phone, data = excluded.data').run(
      s.id,
      s.phone,
      JSON.stringify(s),
    );
  },
};

/* ---------- Requests ---------- */

export const Requests = {
  list(filter: { citizenPhone?: string; assignedTo?: string } = {}): ServiceRequest[] {
    if (filter.citizenPhone)
      return db.prepare('SELECT data FROM requests WHERE citizen_phone = ? ORDER BY created_at DESC').all(filter.citizenPhone).map(parse<ServiceRequest>);
    if (filter.assignedTo)
      return db.prepare('SELECT data FROM requests WHERE assigned_to = ? ORDER BY created_at DESC').all(filter.assignedTo).map(parse<ServiceRequest>);
    return db.prepare('SELECT data FROM requests ORDER BY created_at DESC').all().map(parse<ServiceRequest>);
  },
  get(id: string): ServiceRequest | undefined {
    const row = db.prepare('SELECT data FROM requests WHERE id = ?').get(id);
    return row ? parse<ServiceRequest>(row) : undefined;
  },
  nextId() {
    const ids = db.prepare('SELECT id FROM requests').all().map((r) => (r as { id: string }).id);
    return `ALP-${new Date().getFullYear()}-${nextNumber(ids, 1000)}`;
  },
  save(r: ServiceRequest) {
    db.prepare(
      `INSERT INTO requests (id, citizen_phone, assigned_to, created_at, data) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET assigned_to = excluded.assigned_to, data = excluded.data`,
    ).run(r.id, r.citizenPhone, r.assignedTo, r.createdAt, JSON.stringify(r));
  },
  /** Keep the citizen's name on their requests in sync after a profile edit. */
  renameCitizen(phone: string, name: string) {
    for (const r of Requests.list({ citizenPhone: phone })) Requests.save({ ...r, citizenName: name });
  },
};

/* ---------- Emergencies ---------- */

export const Emergencies = {
  list(filter: { citizenPhone?: string } = {}): EmergencyRequest[] {
    if (filter.citizenPhone)
      return db.prepare('SELECT data FROM emergencies WHERE citizen_phone = ? ORDER BY created_at DESC').all(filter.citizenPhone).map(parse<EmergencyRequest>);
    return db.prepare('SELECT data FROM emergencies ORDER BY created_at DESC').all().map(parse<EmergencyRequest>);
  },
  get(id: string): EmergencyRequest | undefined {
    const row = db.prepare('SELECT data FROM emergencies WHERE id = ?').get(id);
    return row ? parse<EmergencyRequest>(row) : undefined;
  },
  nextId() {
    const ids = db.prepare('SELECT id FROM emergencies').all().map((r) => (r as { id: string }).id);
    return `EMG-${new Date().getFullYear()}-${String(nextNumber(ids, 78)).padStart(3, '0')}`;
  },
  save(e: EmergencyRequest) {
    db.prepare(
      `INSERT INTO emergencies (id, citizen_phone, created_at, data) VALUES (?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET data = excluded.data`,
    ).run(e.id, e.citizenPhone ?? null, e.createdAt, JSON.stringify(e));
  },
};

/* ---------- OTPs ---------- */

export interface OtpRow {
  code: string;
  expires_at: number;
  sent_at: number;
  attempts: number;
}

export const Otps = {
  get(phone: string, kind: string) {
    return db.prepare('SELECT code, expires_at, sent_at, attempts FROM otps WHERE phone = ? AND kind = ?').get(phone, kind) as
      | OtpRow
      | undefined;
  },
  put(phone: string, kind: string, code: string, expiresAt: number) {
    db.prepare(
      `INSERT INTO otps (phone, kind, code, expires_at, sent_at, attempts) VALUES (?, ?, ?, ?, ?, 0)
       ON CONFLICT(phone, kind) DO UPDATE SET code = excluded.code, expires_at = excluded.expires_at, sent_at = excluded.sent_at, attempts = 0`,
    ).run(phone, kind, code, expiresAt, Date.now());
  },
  bumpAttempts(phone: string, kind: string) {
    db.prepare('UPDATE otps SET attempts = attempts + 1 WHERE phone = ? AND kind = ?').run(phone, kind);
  },
  delete(phone: string, kind: string) {
    db.prepare('DELETE FROM otps WHERE phone = ? AND kind = ?').run(phone, kind);
  },
};

/* ---------- Demo data ---------- */

function seed() {
  for (const c of SEED_CITIZENS) Citizens.save(c);
  for (const r of SEED_REQUESTS) Requests.save(r);
  for (const e of SEED_EMERGENCIES) Emergencies.save(e);
}

const count = (table: string) => (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

/**
 * First start: create the 13 staff slots (1 admin + 12 officers; the admin edits names and
 * numbers in the app). Sample citizens / requests are loaded only in demo mode.
 */
export function initData() {
  if (count('staff') === 0) {
    for (const s of STAFF) StaffDir.save(s.role === 'admin' && config.adminPhone ? { ...s, phone: config.adminPhone } : s);
  }
  if (config.demoMode && count('citizens') === 0) seed();
}

/** Admin "reset demo": wipe everything and load the demo data again. */
export function resetDemo() {
  db.exec('DELETE FROM citizens; DELETE FROM requests; DELETE FROM emergencies; DELETE FROM otps;');
  seed();
}
