import { randomUUID } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import path from 'node:path';

import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { HTTPException } from 'hono/http-exception';
import { logger } from 'hono/logger';
import { z } from 'zod';

import { AREAS, isUrgentService, SERVICES } from '@/data/services';
import { routeRequest } from '@/data/staff';
import {
  ageFromDob,
  docTypeForAge,
  isValidAadhaar,
  isValidEmail,
  isValidVoterId,
  MASKED_AADHAAR,
} from '@/lib/citizen';
import { openRequestFor } from '@/lib/requests';
import type { AreaId, Citizen, EmergencyRequest, RequestStatus, ServiceId, ServiceRequest, Staff } from '@/types';

import {
  checkOtp,
  fail,
  issueOtp,
  readUser,
  registrationToken,
  requireAdmin,
  requireCitizen,
  requireStaff,
  requireUser,
  sessionToken,
  verifiedPhone,
  type Env,
} from './auth.ts';
import { config } from './config.ts';
import { Citizens, docKeyFor, Emergencies, initData, Requests, resetDemo, StaffDir, UPLOAD_DIR } from './db.ts';

initData();

const app = new Hono<Env>();
app.use(logger());
app.use(cors());
app.use(readUser);

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  if (err instanceof z.ZodError) return c.json({ error: 'validation', issues: err.issues }, 400);
  console.error(err);
  return c.json({ error: 'server_error' }, 500);
});

/* ---------- Validation ---------- */

const phone = z.string().regex(/^[6-9]\d{9}$/);
const areaId = z.enum(AREAS as [AreaId, ...AreaId[]]);
const uploadPath = z.string().regex(/^\/uploads\/[\w-]+\.(jpg|jpeg|png|webp|heic)$/);

const CitizenInput = z
  .object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().toLowerCase().refine(isValidEmail),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    docNumber: z.string().trim(),
    docPhoto: uploadPath.optional(),
    guardianName: z.string().trim().max(80).optional(),
    area: areaId,
    village: z.string().trim().min(1).max(80),
    address: z.string().trim().max(200).default(''),
  })
  .transform((v, ctx) => {
    const age = ageFromDob(v.dob);
    if (Number.isNaN(age) || age < 0 || age > 120) {
      ctx.addIssue({ code: 'custom', path: ['dob'], message: 'invalid_dob' });
      return z.NEVER;
    }
    // Age decides the ID: 18+ → voter ID (EPIC), under 18 → Aadhaar + guardian.
    const docType = docTypeForAge(age);
    if (docType === 'voter' && !isValidVoterId(v.docNumber)) ctx.addIssue({ code: 'custom', path: ['docNumber'], message: 'invalid_voter_id' });
    // A masked Aadhaar ("XXXXXXXX9012") means "keep the one on file"; the route checks it matches.
    if (docType === 'aadhaar' && !isValidAadhaar(v.docNumber) && !MASKED_AADHAAR.test(v.docNumber))
      ctx.addIssue({ code: 'custom', path: ['docNumber'], message: 'invalid_aadhaar' });
    if (docType === 'aadhaar' && !v.guardianName) ctx.addIssue({ code: 'custom', path: ['guardianName'], message: 'required' });
    return { ...v, docType, guardianName: docType === 'aadhaar' ? v.guardianName : undefined };
  });

const NewRequest = z
  .object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().min(1).max(1000),
    service: z.enum(SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]]),
    subType: z.string(),
    area: areaId,
    village: z.string().trim().min(1).max(80),
    attachments: z.array(uploadPath).max(4).default([]),
  })
  .refine((v) => SERVICES.find((s) => s.id === v.service)!.subTypes.some((st) => st.key === v.subType), {
    path: ['subType'],
  });

/** Which status a request may move to from its current status. */
const NEXT: Record<RequestStatus, RequestStatus[]> = {
  registered: ['approved', 'rejected'],
  approved: ['in_progress', 'resolved'],
  in_progress: ['resolved'],
  resolved: [],
  rejected: [],
};

/* ---------- Auth ---------- */

app.get('/health', (c) => c.json({ ok: true }));

/** What the app should show: demo accounts / reset button only in demo mode. */
app.get('/config', (c) => c.json({ demoMode: config.demoMode }));

app.post('/auth/otp', async (c) => {
  const body = z.object({ phone, kind: z.enum(['citizen', 'staff']) }).parse(await c.req.json());
  if (body.kind === 'staff' && !StaffDir.byPhone(body.phone)) fail(404, 'staff_not_found');
  const code = await issueOtp(body.phone, body.kind);
  return c.json({ ok: true, devCode: config.devOtp ? code : undefined });
});

app.post('/auth/verify', async (c) => {
  const body = z.object({ phone, kind: z.enum(['citizen', 'staff']), code: z.string().regex(/^\d{4}$/) }).parse(await c.req.json());
  checkOtp(body.phone, body.kind, body.code);

  if (body.kind === 'staff') {
    const staff = StaffDir.byPhone(body.phone) ?? fail(404, 'staff_not_found');
    return c.json({ token: await sessionToken('staff', staff.id), staff });
  }
  const citizen = Citizens.get(body.phone);
  if (citizen) return c.json({ token: await sessionToken('citizen', citizen.phone), citizen });
  return c.json({ registrationToken: await registrationToken(body.phone) });
});

/** Finish sign-up. Needs the registration token from /auth/verify. */
app.post('/auth/register', async (c) => {
  const verified = await verifiedPhone(c);
  if (!verified) fail(401, 'unauthorized');
  if (Citizens.get(verified!)) fail(409, 'already_registered');
  const input = CitizenInput.parse(await c.req.json());
  if (MASKED_AADHAAR.test(input.docNumber)) fail(400, 'invalid_aadhaar');
  checkDocFree(input.docType, input.docNumber, verified!);
  const citizen = Citizens.save({ ...input, phone: verified!, createdAt: new Date().toISOString() });
  return c.json({ token: await sessionToken('citizen', citizen.phone), citizen });
});

/** One ID document = one account. Blocks a voter ID / Aadhaar already used by another phone. */
function checkDocFree(docType: Citizen['docType'], docNumber: string, phone: string) {
  const key = docKeyFor(docType, docNumber);
  const owner = key ? Citizens.phoneForDoc(key) : undefined;
  if (owner && owner !== phone) fail(409, 'doc_taken');
}

app.get('/me', (c) => {
  const user = requireUser(c);
  if (user.role === 'citizen') return c.json({ citizen: Citizens.get(user.phone) ?? fail(401, 'unauthorized') });
  return c.json({ staff: user.staff });
});

app.put('/me', async (c) => {
  const phoneNo = requireCitizen(c);
  const existing = Citizens.get(phoneNo) ?? fail(404, 'not_found');
  const input = CitizenInput.parse(await c.req.json());
  // A masked Aadhaar is only accepted as "unchanged": it must be the one already on file.
  if (MASKED_AADHAAR.test(input.docNumber) && (existing.docType !== 'aadhaar' || input.docNumber !== existing.docNumber))
    fail(400, 'invalid_aadhaar');
  checkDocFree(input.docType, input.docNumber, existing.phone);
  // Staff verification stays only while the checked details (name, DOB, ID) are unchanged.
  const newKey = docKeyFor(input.docType, input.docNumber);
  const sameId =
    input.name === existing.name &&
    input.dob === existing.dob &&
    input.docType === existing.docType &&
    (input.docNumber === existing.docNumber || (!!newKey && Citizens.phoneForDoc(newKey) === existing.phone));
  const citizen = Citizens.save({
    ...input,
    phone: existing.phone,
    createdAt: existing.createdAt,
    verified: sameId ? existing.verified : undefined,
  });
  if (citizen.name !== existing.name) Requests.renameCitizen(citizen.phone, citizen.name);
  return c.json({ citizen });
});

/**
 * Staff: mark a citizen's ID as checked (or undo it). Admin for anyone; an officer only for
 * citizens who have a request in their queue.
 */
app.put('/citizens/:phone/verified', async (c) => {
  const staff = requireStaff(c);
  const { verified } = z.object({ verified: z.boolean() }).parse(await c.req.json());
  const existing = Citizens.get(c.req.param('phone')) ?? fail(404, 'not_found');
  if (staff.role !== 'admin' && !Requests.list({ assignedTo: staff.id }).some((r) => r.citizenPhone === existing.phone))
    fail(403, 'forbidden');
  const citizen = Citizens.save({
    ...existing,
    verified: verified ? { by: staff.id, at: new Date().toISOString() } : undefined,
  });
  return c.json({ citizen });
});

/* ---------- Staff directory ---------- */

/** Public office directory: names + numbers of the admin and area officers (shown to citizens on their requests). */
app.get('/staff', (c) => c.json({ staff: StaffDir.list() }));

/** Admin: change an officer's (or their own) name and mobile number. Area and service stay fixed. */
app.put('/staff/:id', async (c) => {
  requireAdmin(c);
  const existing = StaffDir.get(c.req.param('id')) ?? fail(404, 'not_found');
  const name = z.string().trim().max(80);
  const body = z
    .object({ name: z.object({ mr: name.min(1), hi: name.default(''), en: name.default('') }), phone })
    .parse(await c.req.json());
  const owner = StaffDir.byPhone(body.phone);
  if (owner && owner.id !== existing.id) fail(409, 'phone_taken');
  const updated: Staff = {
    ...existing,
    phone: body.phone,
    // Hindi / English names are optional; fall back to the Marathi name.
    name: { mr: body.name.mr, hi: body.name.hi || body.name.mr, en: body.name.en || body.name.mr },
  };
  StaffDir.save(updated);
  return c.json({ staff: updated });
});

/* ---------- Requests ---------- */

app.get('/requests', (c) => {
  const user = requireUser(c);
  if (user.role === 'citizen') return c.json({ requests: Requests.list({ citizenPhone: user.phone }) });
  if (user.role === 'operator') return c.json({ requests: Requests.list({ assignedTo: user.staff.id }) });
  return c.json({ requests: Requests.list() });
});

app.get('/requests/:id', (c) => {
  const user = requireUser(c);
  const r = Requests.get(c.req.param('id')) ?? fail(404, 'not_found');
  if (user.role === 'citizen') {
    if (r.citizenPhone !== user.phone) fail(404, 'not_found');
    return c.json({ request: r });
  }
  if (user.role === 'operator' && r.assignedTo !== user.staff.id) fail(403, 'forbidden');
  // Staff also get the citizen's profile to verify identity and call back.
  return c.json({ request: r, citizen: Citizens.get(r.citizenPhone) ?? null });
});

app.post('/requests', async (c) => {
  const citizen = Citizens.get(requireCitizen(c)) ?? fail(401, 'unauthorized');
  const input = NewRequest.parse(await c.req.json());
  // One open request per service: wait until the previous one is resolved / rejected.
  if (openRequestFor(Requests.list({ citizenPhone: citizen.phone }), input.service)) fail(409, 'open_request_exists');
  const now = new Date().toISOString();
  const req: ServiceRequest = {
    ...input,
    id: Requests.nextId(),
    status: 'registered',
    createdAt: now,
    timeline: [{ status: 'registered', at: now }],
    citizenPhone: citizen.phone,
    citizenName: citizen.name,
    // Health → admin (urgent). Everything else → the operator for that area + service.
    assignedTo: routeRequest(input.service, input.area),
    priority: isUrgentService(input.service) ? 'urgent' : 'normal',
  };
  Requests.save(req);
  return c.json({ request: req }, 201);
});

app.patch('/requests/:id/status', async (c) => {
  const staff = requireStaff(c);
  const body = z
    .object({ status: z.enum(['approved', 'in_progress', 'resolved', 'rejected']), note: z.string().trim().max(500).optional() })
    .parse(await c.req.json());
  const r = Requests.get(c.req.param('id')) ?? fail(404, 'not_found');
  if (staff.role !== 'admin' && r.assignedTo !== staff.id) fail(403, 'forbidden');
  if (!NEXT[r.status].includes(body.status)) fail(409, 'bad_transition');
  if (body.status === 'rejected' && !body.note) fail(400, 'reason_required');
  const updated: ServiceRequest = {
    ...r,
    status: body.status,
    timeline: [...r.timeline, { status: body.status, at: new Date().toISOString(), note: body.note || undefined, by: staff.id }],
  };
  Requests.save(updated);
  return c.json({ request: updated });
});

/* ---------- Emergencies ---------- */

app.get('/emergencies', (c) => {
  const user = requireUser(c);
  if (user.role === 'citizen') return c.json({ emergencies: Emergencies.list({ citizenPhone: user.phone }) });
  requireAdmin(c);
  return c.json({ emergencies: Emergencies.list() });
});

/** Open to everyone — an emergency must not need a login. */
app.post('/emergencies', async (c) => {
  const input = z
    .object({
      type: z.enum(['ambulance', 'hospital', 'medicine']),
      patientName: z.string().trim().min(1).max(80),
      phone: z.string().regex(/^\d{10}$/),
      location: z.string().trim().min(1).max(200),
      details: z.string().trim().max(500).default(''),
    })
    .parse(await c.req.json());
  const user = c.get('user');
  const e: EmergencyRequest = {
    ...input,
    id: Emergencies.nextId(),
    createdAt: new Date().toISOString(),
    status: 'new',
    citizenPhone: user?.role === 'citizen' ? user.phone : undefined,
  };
  Emergencies.save(e);
  console.log(`[emergency] ${e.id} ${e.type} ${e.phone} — ${e.location}`);
  return c.json({ emergency: e }, 201);
});

app.patch('/emergencies/:id', async (c) => {
  requireAdmin(c);
  const { status } = z.object({ status: z.enum(['acknowledged', 'closed']) }).parse(await c.req.json());
  const e = Emergencies.get(c.req.param('id')) ?? fail(404, 'not_found');
  const updated = { ...e, status };
  Emergencies.save(updated);
  return c.json({ emergency: updated });
});

/* ---------- Uploads ---------- */

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic' };

/** Photo upload for requests and ID documents. Needs a citizen session or a registration token. */
app.post('/uploads', async (c) => {
  if (!(await verifiedPhone(c))) fail(401, 'unauthorized');
  const body = await c.req.parseBody();
  const file = body.file;
  if (!(file instanceof File)) return fail(400, 'validation');
  // Phones do not always send a content type; fall back to the file name's extension.
  const fromName = file.name.split('.').pop()?.toLowerCase().replace('jpeg', 'jpg');
  const ext = EXT[file.type] ?? (fromName && Object.values(EXT).includes(fromName) ? fromName : undefined);
  if (!ext) fail(400, 'unsupported_type');
  if (file.size > config.maxUploadBytes) fail(400, 'too_large');
  const name = `${randomUUID()}.${ext}`;
  await writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return c.json({ path: `/uploads/${name}` }, 201);
});

app.get('/uploads/:name', async (c) => {
  const name = c.req.param('name');
  if (!/^[\w-]+\.(jpg|png|webp|heic)$/.test(name)) fail(404, 'not_found');
  const ext = name.split('.').pop()!;
  const type = Object.keys(EXT).find((k) => EXT[k] === ext)!;
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    return c.body(data, 200, { 'Content-Type': type, 'Cache-Control': 'private, max-age=86400' });
  } catch {
    return fail(404, 'not_found');
  }
});

/* ---------- Admin ---------- */

/** Demo mode only: wipe citizens / requests / emergencies and load the sample data again. */
app.post('/admin/reset', (c) => {
  requireAdmin(c);
  if (!config.demoMode) fail(403, 'forbidden');
  resetDemo();
  return c.json({ ok: true });
});

/* ---------- Start ---------- */

serve({ fetch: app.fetch, port: config.port, hostname: '0.0.0.0' }, ({ port }) => {
  const lan = Object.values(networkInterfaces())
    .flat()
    .find((i) => i && i.family === 'IPv4' && !i.internal)?.address;
  console.log(`API ready → http://localhost:${port}${lan ? `  ·  phone: http://${lan}:${port}` : ''}`);
  if (config.devOtp) console.log('Dev OTP mode: codes are printed here and shown in the app (no SMS provider set).');
  console.log(config.demoMode ? 'Demo mode: sample data loaded, reset allowed.' : 'Live mode: no sample data, reset disabled.');
});
