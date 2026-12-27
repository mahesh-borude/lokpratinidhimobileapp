export type Lang = 'mr' | 'hi' | 'en';

/** Text available in all three app languages. */
export type Localized = Record<Lang, string>;

export type ServiceId = 'personal' | 'community' | 'education' | 'agri' | 'health';

export type AreaId = 'omerga' | 'lohara' | 'murum';

/**
 * Request lifecycle:
 *   registered → approved → in_progress → resolved
 *   registered → rejected
 */
export type RequestStatus = 'registered' | 'approved' | 'in_progress' | 'resolved' | 'rejected';

export type Priority = 'normal' | 'urgent';

export interface TimelineEvent {
  status: RequestStatus;
  at: string; // ISO date
  note?: string;
  by?: string; // staff id who made the change
}

export interface ServiceRequest {
  id: string; // ALP-2026-1042
  title: string;
  description: string;
  service: ServiceId;
  subType: string; // key from SERVICES[service].subTypes
  area: AreaId;
  village: string;
  status: RequestStatus;
  createdAt: string;
  attachments: string[]; // local image URIs
  timeline: TimelineEvent[];
  citizenPhone: string;
  citizenName: string;
  /** Staff id the request is routed to (area operator, or admin for health). */
  assignedTo: string;
  priority: Priority;
}

export type EmergencyType = 'ambulance' | 'hospital' | 'medicine';
export type EmergencyStatus = 'new' | 'acknowledged' | 'closed';

export interface EmergencyRequest {
  id: string; // EMG-2026-079
  type: EmergencyType;
  patientName: string;
  phone: string;
  location: string;
  details: string;
  createdAt: string;
  status: EmergencyStatus;
  citizenPhone?: string;
}

/** age >= 18 → voter id (EPIC), age < 18 → Aadhaar */
export type DocType = 'voter' | 'aadhaar';

export interface Citizen {
  name: string;
  phone: string;
  email: string;
  dob: string; // YYYY-MM-DD
  docType: DocType;
  /** Voter ID in full; Aadhaar masked to the last 4 digits ("XXXXXXXX9012"), never stored in full. */
  docNumber: string;
  docPhoto?: string;
  guardianName?: string;
  area: AreaId;
  village: string;
  address: string;
  createdAt: string;
  /** Set when a staff member has checked the ID (e.g. voter ID on the ECI electoral search). */
  verified?: { by: string; at: string };
}

export type StaffRole = 'admin' | 'operator';

export interface Staff {
  id: string;
  name: Localized;
  phone: string;
  role: StaffRole;
  /** Operators only: the area and service they handle. */
  area?: AreaId;
  service?: ServiceId;
}

export type Session = { role: 'citizen'; phone: string } | { role: StaffRole; staffId: string };

export interface Notice {
  id: string;
  date: string; // ISO
  title: Localized;
  body: Localized;
  kind: 'event' | 'scheme' | 'education' | 'update';
}
