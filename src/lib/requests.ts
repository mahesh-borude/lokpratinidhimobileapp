import type { RequestStatus, ServiceId, ServiceRequest } from '@/types';

/** A request is open until it is resolved or rejected. */
export const isOpenStatus = (status: RequestStatus) => status !== 'resolved' && status !== 'rejected';

/**
 * One open request per service: a citizen can raise a new request for a service only after
 * their previous one for that service is resolved or rejected.
 */
export const openRequestFor = (requests: ServiceRequest[], service: ServiceId) =>
  requests.find((r) => r.service === service && isOpenStatus(r.status));
