import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { api, ApiError, uploadImage } from '@/api/client';
import type {
  Citizen,
  EmergencyRequest,
  EmergencyStatus,
  Lang,
  Localized,
  RequestStatus,
  ServiceRequest,
  Session,
  Staff,
} from '@/types';

/**
 * App state. The server (../server) is the source of truth; this store holds the
 * logged-in session plus a cache of the lists the current user may see.
 * Saved on the device: lang, token, session, citizen, read notices, and the staff directory.
 */

export type OtpKind = 'citizen' | 'staff';
export type CitizenInput = Omit<Citizen, 'phone' | 'createdAt' | 'docType' | 'verified'>;
type NewRequest = Pick<ServiceRequest, 'title' | 'description' | 'service' | 'subType' | 'area' | 'village' | 'attachments'>;
type NewEmergency = Pick<EmergencyRequest, 'type' | 'patientName' | 'phone' | 'location' | 'details'>;
type VerifyResult = { status: 'loggedIn' } | { status: 'register'; registrationToken: string };

interface AppState {
  lang: Lang;
  token: string | null;
  session: Session | null;
  citizen: Citizen | null;
  requests: ServiceRequest[];
  emergencies: EmergencyRequest[];
  readNoticeIds: string[];
  /** Admin + area officers, from the server (names / numbers are edited by the admin). */
  staff: Staff[];
  /** Server is in demo mode: show demo accounts and the reset button. */
  demoMode: boolean;

  setLang: (lang: Lang) => void;
  /** Load the staff directory and server settings (no login needed). */
  loadDirectory: () => Promise<void>;
  /** Admin only: change an officer's name / mobile number. */
  updateStaff: (id: string, input: { name: Localized; phone: string }) => Promise<void>;
  /** Sends an OTP. In dev mode (no SMS provider) the server returns the code. */
  requestOtp: (phone: string, kind: OtpKind) => Promise<{ devCode?: string }>;
  verifyOtp: (phone: string, code: string, kind: OtpKind) => Promise<VerifyResult>;
  /** Create the citizen account (with the registration token) or update the logged-in profile. */
  saveProfile: (input: CitizenInput, registrationToken?: string) => Promise<void>;
  logout: () => void;

  /** Reload requests (and emergencies, if allowed) for the logged-in user. */
  refresh: () => Promise<void>;
  addRequest: (r: NewRequest) => Promise<ServiceRequest>;
  updateRequestStatus: (id: string, status: RequestStatus, note?: string) => Promise<void>;
  addEmergency: (e: NewEmergency) => Promise<EmergencyRequest>;
  setEmergencyStatus: (id: string, status: EmergencyStatus) => Promise<void>;
  markNoticesRead: (ids: string[]) => void;
  /** Admin only: wipe the server and reload demo data. */
  resetDemo: () => Promise<void>;
}

const signedOut = { token: null, session: null, citizen: null, requests: [], emergencies: [] };

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      /** API call with the session token; logs out if the server rejects the token. */
      const authed = async <T>(path: string, opts: Parameters<typeof api>[1] = {}) => {
        try {
          return await api<T>(path, { ...opts, token: get().token });
        } catch (e) {
          if (e instanceof ApiError && e.status === 401) set(signedOut);
          throw e;
        }
      };

      return {
        lang: 'mr',
        ...signedOut,
        readNoticeIds: [],
        staff: [],
        demoMode: false,

        setLang: (lang) => set({ lang }),

        loadDirectory: async () => {
          const [cfg, dir] = await Promise.all([api<{ demoMode: boolean }>('/config'), api<{ staff: Staff[] }>('/staff')]);
          set({ demoMode: cfg.demoMode, staff: dir.staff });
          // The logged-in officer was removed from the directory → sign out.
          const session = get().session;
          if (session && session.role !== 'citizen' && !dir.staff.some((s) => s.id === session.staffId)) set(signedOut);
        },

        updateStaff: async (id, input) => {
          const res = await authed<{ staff: Staff }>(`/staff/${id}`, { method: 'PUT', body: input });
          set({ staff: get().staff.map((s) => (s.id === id ? res.staff : s)) });
        },

        requestOtp: (phone, kind) => api('/auth/otp', { body: { phone, kind } }),

        verifyOtp: async (phone, code, kind) => {
          const res = await api<{ token?: string; citizen?: Citizen; staff?: Staff; registrationToken?: string }>(
            '/auth/verify',
            { body: { phone, code, kind } },
          );
          if (res.registrationToken) return { status: 'register', registrationToken: res.registrationToken };
          if (res.staff) set({ ...signedOut, token: res.token!, session: { role: res.staff.role, staffId: res.staff.id } });
          else set({ ...signedOut, token: res.token!, session: { role: 'citizen', phone }, citizen: res.citizen! });
          return { status: 'loggedIn' };
        },

        saveProfile: async (input, registrationToken) => {
          const token = registrationToken ?? get().token;
          if (!token) throw new ApiError('unauthorized', 401);
          const docPhoto = input.docPhoto ? await uploadImage(input.docPhoto, token) : undefined;
          const body = { ...input, docPhoto };
          if (registrationToken) {
            const res = await api<{ token: string; citizen: Citizen }>('/auth/register', { body, token });
            set({ ...signedOut, token: res.token, session: { role: 'citizen', phone: res.citizen.phone }, citizen: res.citizen });
          } else {
            const res = await authed<{ citizen: Citizen }>('/me', { method: 'PUT', body });
            set({ citizen: res.citizen });
          }
        },

        logout: () => set(signedOut),

        refresh: async () => {
          const session = get().session;
          if (!session) return;
          const canSeeEmergencies = session.role === 'citizen' || session.role === 'admin';
          const [r, e, dir, me] = await Promise.all([
            authed<{ requests: ServiceRequest[] }>('/requests'),
            canSeeEmergencies ? authed<{ emergencies: EmergencyRequest[] }>('/emergencies') : null,
            api<{ staff: Staff[] }>('/staff'),
            // Citizen profile too, so a staff "ID verified" mark shows up without logging in again.
            session.role === 'citizen' ? authed<{ citizen: Citizen }>('/me') : null,
          ]);
          set({
            requests: r.requests,
            staff: dir.staff,
            ...(e ? { emergencies: e.emergencies } : null),
            ...(me ? { citizen: me.citizen } : null),
          });
        },

        addRequest: async (r) => {
          const token = get().token!;
          const attachments = await Promise.all(r.attachments.map((uri) => uploadImage(uri, token)));
          const res = await authed<{ request: ServiceRequest }>('/requests', { body: { ...r, attachments } });
          set({ requests: [res.request, ...get().requests] });
          return res.request;
        },

        updateRequestStatus: async (id, status, note) => {
          const res = await authed<{ request: ServiceRequest }>(`/requests/${id}/status`, {
            method: 'PATCH',
            body: { status, note: note || undefined },
          });
          set({ requests: get().requests.map((r) => (r.id === id ? res.request : r)) });
        },

        addEmergency: async (e) => {
          const res = await authed<{ emergency: EmergencyRequest }>('/emergencies', { body: e });
          set({ emergencies: [res.emergency, ...get().emergencies] });
          return res.emergency;
        },

        setEmergencyStatus: async (id, status) => {
          const res = await authed<{ emergency: EmergencyRequest }>(`/emergencies/${id}`, { method: 'PATCH', body: { status } });
          set({ emergencies: get().emergencies.map((e) => (e.id === id ? res.emergency : e)) });
        },

        markNoticesRead: (ids) => set({ readNoticeIds: Array.from(new Set([...get().readNoticeIds, ...ids])) }),

        resetDemo: async () => {
          await authed('/admin/reset', { method: 'POST' });
          set(signedOut);
        },
      };
    },
    {
      name: 'lokpratinidhi-store',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        lang: s.lang,
        token: s.token,
        session: s.session,
        citizen: s.citizen,
        readNoticeIds: s.readNoticeIds,
        staff: s.staff,
        demoMode: s.demoMode,
      }),
      // Older versions kept all demo data on the device; keep only the language.
      migrate: (persisted, version) =>
        (version < 3 ? { lang: (persisted as { lang?: Lang })?.lang ?? 'mr' } : persisted) as AppState,
    },
  ),
);

/* ---------- Selectors ---------- */

/** The logged-in citizen, or null. */
export const useCitizen = (): Citizen | null => useAppStore((s) => (s.session?.role === 'citizen' ? s.citizen : null));

/** The logged-in staff member (admin / operator), or null. */
export const useStaffUser = (): Staff | null =>
  useAppStore((s) => {
    const session = s.session;
    return session && session.role !== 'citizen' ? (s.staff.find((x) => x.id === session.staffId) ?? null) : null;
  });

/** A staff member by id (e.g. the officer a request is assigned to). */
export const useStaffMember = (id: string | undefined): Staff | undefined =>
  useAppStore((s) => (id ? s.staff.find((x) => x.id === id) : undefined));

/** Requests visible to a staff member: admin sees all, operator sees their own queue. */
export const visibleTo = (staff: Staff, requests: ServiceRequest[]) =>
  staff.role === 'admin' ? requests : requests.filter((r) => r.assignedTo === staff.id);

/** Can this staff member change the status of this request? */
export const canAct = (staff: Staff, r: ServiceRequest) => staff.role === 'admin' || r.assignedTo === staff.id;

/** Keeps the lists fresh while a portal is open (initial load + every 15 s). */
export function startAutoRefresh() {
  const tick = () => useAppStore.getState().refresh().catch(() => {});
  tick();
  const id = setInterval(tick, 15000);
  return () => clearInterval(id);
}
