import type { Notice } from '@/types';

export const NOTICES: Notice[] = [
  {
    id: 'n1',
    date: '2026-11-05',
    kind: 'scheme',
    title: {
      mr: 'शेतकरी पीक नुकसान मदत अर्ज सुरू',
      hi: 'किसान फसल नुकसान सहायता आवेदन शुरू',
      en: 'Farmer crop-loss relief applications open',
    },
    body: {
      mr: 'अतिवृष्टीमुळे झालेल्या नुकसानीसाठी मदत अर्ज मतदारसंघ कार्यालयात स्वीकारले जात आहेत.',
      hi: 'अतिवृष्टि से हुए नुकसान के लिए सहायता आवेदन कार्यालय में स्वीकार किए जा रहे हैं।',
      en: 'Applications for relief from heavy-rain crop damage are being accepted at the office.',
    },
  },
  {
    id: 'n2',
    date: '2026-11-02',
    kind: 'event',
    title: { mr: 'रक्तदान शिबिर — ओमरगा', hi: 'रक्तदान शिविर — उमरगा', en: 'Blood donation camp — Omerga' },
    body: {
      mr: 'रविवारी सकाळी ९ ते दुपारी २, प्राथमिक आरोग्य केंद्र परिसर.',
      hi: 'रविवार सुबह ९ से दोपहर २, प्राथमिक स्वास्थ्य केंद्र परिसर।',
      en: 'Sunday 9 am to 2 pm, Primary Health Centre premises.',
    },
  },
  {
    id: 'n3',
    date: '2026-10-28',
    kind: 'education',
    title: { mr: 'शिष्यवृत्ती निश्चिती वेळापत्रक', hi: 'छात्रवृत्ति निर्धारण समय-सारिणी', en: 'Scholarship schedule announced' },
    body: {
      mr: 'इयत्ता ५ वी ते १२ वी च्या विद्यार्थ्यांसाठी शिष्यवृत्ती अर्जाची अंतिम तारीख जाहीर.',
      hi: 'कक्षा ५ से १२ के छात्रों के लिए छात्रवृत्ति आवेदन की अंतिम तिथि घोषित।',
      en: 'Last date announced for scholarship applications for classes 5 to 12.',
    },
  },
];
