import type { AreaId, ServiceId, Staff } from '@/types';

import { AREAS, isUrgentService } from './services';

/**
 * Staff posts and their starting (demo) names / numbers.
 * - 1 admin (MLA office) — sees everything, and receives all health / emergency requests directly.
 * - 1 operator per area per service (3 areas × 4 services = 12) — sees only their own queue.
 * The server copies this list into its database on first start; after that the admin
 * changes names and mobile numbers in the app (Team tab), and the app reads them from /staff.
 * The ids (posts) stay fixed because requests are routed by them.
 */

export const OPERATOR_SERVICES: ServiceId[] = ['personal', 'community', 'education', 'agri'];

const name = (mr: string, en: string) => ({ mr, hi: mr, en });

export const ADMIN: Staff = {
  id: 'admin',
  name: name('संतोष देशमुख', 'Santosh Deshmukh'),
  phone: '9000000000',
  role: 'admin',
};

const OPERATOR_NAMES: Record<AreaId, [string, string][]> = {
  omerga: [
    ['राहुल जाधव', 'Rahul Jadhav'],
    ['सुनीता माने', 'Sunita Mane'],
    ['अमोल पाटील', 'Amol Patil'],
    ['प्रिया शिंदे', 'Priya Shinde'],
  ],
  lohara: [
    ['विजय गायकवाड', 'Vijay Gaikwad'],
    ['मीना सूर्यवंशी', 'Meena Suryavanshi'],
    ['नितीन बिराजदार', 'Nitin Birajdar'],
    ['अश्विनी काळे', 'Ashwini Kale'],
  ],
  murum: [
    ['सचिन मुळे', 'Sachin Mule'],
    ['कविता पवार', 'Kavita Pawar'],
    ['योगेश घोडके', 'Yogesh Ghodke'],
    ['रुपाली कदम', 'Rupali Kadam'],
  ],
};

export const operatorId = (area: AreaId, service: ServiceId) => `op-${area}-${service}`;

export const OPERATORS: Staff[] = AREAS.flatMap((area, ai) =>
  OPERATOR_SERVICES.map((service, si) => {
    const [mr, en] = OPERATOR_NAMES[area][si];
    return {
      id: operatorId(area, service),
      name: name(mr, en),
      phone: `9${ai + 1}0000000${si + 1}`, // e.g. 9100000002 = Omerga · Community
      role: 'operator' as const,
      area,
      service,
    };
  }),
);

export const STAFF: Staff[] = [ADMIN, ...OPERATORS];

/** Who receives a new request. */
export const routeRequest = (service: ServiceId, area: AreaId) =>
  isUrgentService(service) ? ADMIN.id : operatorId(area, service);
