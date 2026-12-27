import type { Citizen, EmergencyRequest, RequestStatus, ServiceRequest, TimelineEvent } from '@/types';

import { routeRequest } from './staff';

/**
 * Demo data loaded on first launch (and on "Reset demo").
 * Demo citizen login: 9876543210 (Sujata Pawar). Any 4-digit OTP works.
 */

export const SEED_CITIZENS: Citizen[] = [
  {
    name: 'सुजाता पवार',
    phone: '9876543210',
    email: 'sujata.pawar@example.com',
    dob: '1988-06-14',
    docType: 'voter',
    docNumber: 'MHO1234567',
    area: 'omerga',
    village: 'ओमरगा',
    address: 'शिवाजी चौक, वॉर्ड क्र. ४',
    createdAt: '2026-10-20T09:00:00.000Z',
  },
  {
    name: 'गणेश कांबळे',
    phone: '9823456781',
    email: 'ganesh.k@example.com',
    dob: '1979-02-03',
    docType: 'voter',
    docNumber: 'LHR7654321',
    area: 'lohara',
    village: 'लोहारा',
    address: 'मारुती मंदिराजवळ',
    createdAt: '2026-10-25T09:00:00.000Z',
  },
  {
    name: 'महादेव बिराजदार',
    phone: '9890011223',
    email: 'mahadev.b@example.com',
    dob: '1965-11-21',
    docType: 'voter',
    docNumber: 'MRM2468135',
    area: 'murum',
    village: 'मुरुम',
    address: 'शेतवस्ती, मुरुम रोड',
    createdAt: '2026-10-28T09:00:00.000Z',
  },
  {
    name: 'स्नेहा कुलकर्णी',
    phone: '9812345670',
    email: 'sneha.k@example.com',
    dob: '2010-04-09',
    docType: 'aadhaar',
    docNumber: '523456789015', // passes the Verhoeff check; masked to XXXXXXXX9015 when saved
    guardianName: 'अनिल कुलकर्णी',
    area: 'murum',
    village: 'मुरुम',
    address: 'गणेश नगर',
    createdAt: '2026-11-02T09:00:00.000Z',
  },
];

const byPhone = (phone: string) => SEED_CITIZENS.find((c) => c.phone === phone)!;

function req(
  r: Pick<ServiceRequest, 'id' | 'title' | 'description' | 'service' | 'subType' | 'area' | 'createdAt'> & {
    citizen: string;
    steps?: [RequestStatus, string, string?][]; // [status, iso, note] after "registered"
  },
): ServiceRequest {
  const c = byPhone(r.citizen);
  const assignedTo = routeRequest(r.service, r.area);
  const timeline: TimelineEvent[] = [
    { status: 'registered', at: r.createdAt },
    ...(r.steps ?? []).map(([status, at, note]) => ({ status, at, note, by: assignedTo })),
  ];
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    service: r.service,
    subType: r.subType,
    area: r.area,
    village: c.village,
    createdAt: r.createdAt,
    attachments: [],
    citizenPhone: c.phone,
    citizenName: c.name,
    assignedTo,
    priority: r.service === 'health' ? 'urgent' : 'normal',
    timeline,
    status: timeline[timeline.length - 1].status,
  };
}

export const SEED_REQUESTS: ServiceRequest[] = [
  req({
    id: 'ALP-2026-1048',
    citizen: '9823456781',
    service: 'health',
    subType: 'hospital',
    area: 'lohara',
    title: 'वडिलांना तातडीने रुग्णालयात दाखल करणे',
    description: 'वडिलांना छातीत दुखत आहे. सोलापूर येथील रुग्णालयात दाखल करण्यासाठी मदत हवी आहे.',
    createdAt: '2026-12-07T04:10:00.000Z',
  }),
  req({
    id: 'ALP-2026-1047',
    citizen: '9890011223',
    service: 'community',
    subType: 'light',
    area: 'murum',
    title: 'गल्लीतील पथदिवे बंद',
    description: 'बसस्थानक ते बाजारपेठ रस्त्यावरील ६ पथदिवे गेल्या महिन्यापासून बंद आहेत.',
    createdAt: '2026-12-01T11:00:00.000Z',
    steps: [['rejected', '2026-12-02T10:00:00.000Z', 'हे काम नगरपरिषदेच्या अखत्यारीत येते. कृपया नगरपरिषद कार्यालयात अर्ज करावा.']],
  }),
  req({
    id: 'ALP-2026-1046',
    citizen: '9823456781',
    service: 'personal',
    subType: 'ration',
    area: 'lohara',
    title: 'नवीन रेशन कार्ड',
    description: 'कुटुंब विभक्त झाल्याने नवीन रेशन कार्ड हवे आहे. कागदपत्रे तयार आहेत.',
    createdAt: '2026-11-28T08:30:00.000Z',
    steps: [['approved', '2026-11-29T12:00:00.000Z', 'कागदपत्रे तपासली. तहसील कार्यालयात प्रस्ताव पाठवत आहोत.']],
  }),
  req({
    id: 'ALP-2026-1045',
    citizen: '9876543210',
    service: 'health',
    subType: 'treatment',
    area: 'omerga',
    title: 'आईच्या शस्त्रक्रियेसाठी आर्थिक मदत',
    description: 'आईची हृदय शस्त्रक्रिया आहे. मुख्यमंत्री सहायता निधीतून मदत मिळावी ही विनंती.',
    createdAt: '2026-12-06T07:45:00.000Z',
  }),
  req({
    id: 'ALP-2026-1044',
    citizen: '9812345670',
    service: 'education',
    subType: 'scholarship',
    area: 'murum',
    title: 'इयत्ता १० वी शिष्यवृत्ती',
    description: 'शिष्यवृत्ती अर्ज ऑनलाइन भरताना त्रुटी येत आहे. मार्गदर्शन हवे.',
    createdAt: '2026-12-04T09:15:00.000Z',
  }),
  req({
    id: 'ALP-2026-1043',
    citizen: '9890011223',
    service: 'agri',
    subType: 'crop_loss',
    area: 'murum',
    title: 'अतिवृष्टीमुळे सोयाबीन पीक नुकसान',
    description: '३ एकर सोयाबीन पूर्ण पाण्याखाली गेले. पंचनामा अजून झालेला नाही.',
    createdAt: '2026-12-03T06:00:00.000Z',
  }),
  req({
    id: 'ALP-2026-1042',
    citizen: '9876543210',
    service: 'community',
    subType: 'water',
    area: 'omerga',
    title: 'घरगुती पाणी पुरवठा अडचण',
    description: 'गेल्या दहा दिवसांपासून आमच्या गल्लीत नळाला पाणी येत नाही. कृपया लवकर दुरुस्ती करावी.',
    createdAt: '2026-11-01T10:20:00.000Z',
    steps: [
      ['approved', '2026-11-02T09:00:00.000Z', 'क्षेत्र अधिकाऱ्यांनी पाहणी केली.'],
      ['in_progress', '2026-11-04T12:30:00.000Z', 'पाणीपुरवठा विभागाचे काम सुरू आहे.'],
    ],
  }),
  req({
    id: 'ALP-2026-1041',
    citizen: '9823456781',
    service: 'community',
    subType: 'road',
    area: 'lohara',
    title: 'गाव रस्ता दुरुस्ती',
    description: 'मुख्य चौक ते शाळा रस्त्यावर मोठे खड्डे पडले आहेत.',
    createdAt: '2026-10-30T08:00:00.000Z',
  }),
  req({
    id: 'ALP-2026-1040',
    citizen: '9876543210',
    service: 'education',
    subType: 'job',
    area: 'omerga',
    title: 'MIDC मधील नोकरीविषयी माहिती',
    description: 'मुलाने ITI पूर्ण केले आहे. स्थानिक MIDC मधील भरतीची माहिती हवी.',
    createdAt: '2026-10-27T10:00:00.000Z',
  }),
  req({
    id: 'ALP-2026-1039',
    citizen: '9876543210',
    service: 'personal',
    subType: 'scheme',
    area: 'omerga',
    title: 'शौचालय निर्मिती विनंती',
    description: 'स्वच्छ भारत योजनेअंतर्गत घरगुती शौचालयासाठी अर्ज.',
    createdAt: '2026-10-23T11:00:00.000Z',
    steps: [
      ['approved', '2026-10-24T10:00:00.000Z'],
      ['in_progress', '2026-10-27T10:00:00.000Z'],
      ['resolved', '2026-11-05T16:00:00.000Z', 'अनुदान मंजूर झाले.'],
    ],
  }),
];

export const SEED_EMERGENCIES: EmergencyRequest[] = [
  {
    id: 'EMG-2026-077',
    type: 'ambulance',
    patientName: 'महादेव बिराजदार',
    phone: '9890011223',
    location: 'शेतवस्ती, मुरुम रोड',
    details: 'शेतात काम करताना चक्कर येऊन पडले.',
    createdAt: '2026-12-07T05:30:00.000Z',
    status: 'new',
    citizenPhone: '9890011223',
  },
  {
    id: 'EMG-2026-076',
    type: 'medicine',
    patientName: 'शांताबाई पवार',
    phone: '9876543210',
    location: 'शिवाजी चौक, ओमरगा',
    details: 'इन्सुलिन संपले आहे, मेडिकल बंद आहे.',
    createdAt: '2026-12-05T15:20:00.000Z',
    status: 'acknowledged',
    citizenPhone: '9876543210',
  },
];
