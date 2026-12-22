import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

import { Colors } from '@/constants/theme';
import type { AreaId, Localized, RequestStatus, ServiceId } from '@/types';

type IconName = ComponentProps<typeof Ionicons>['name'];

export interface ServiceDef {
  id: ServiceId;
  icon: IconName;
  color: string;
  soft: string;
  title: Localized;
  description: Localized;
  subTypes: { key: string; label: Localized }[];
}

export const SERVICES: ServiceDef[] = [
  {
    id: 'personal',
    icon: 'person-circle-outline',
    color: Colors.blue,
    soft: Colors.blueSoft,
    title: { mr: 'वैयक्तिक प्रकरणे', hi: 'व्यक्तिगत मामले', en: 'Personal cases' },
    description: {
      mr: 'दाखले, शासकीय योजना, वैयक्तिक अडचणी, न्यायनिवाडा',
      hi: 'प्रमाणपत्र, सरकारी योजनाएँ, व्यक्तिगत समस्याएँ',
      en: 'Certificates, government schemes, personal issues',
    },
    subTypes: [
      { key: 'certificate', label: { mr: 'दाखले / प्रमाणपत्र', hi: 'प्रमाणपत्र', en: 'Certificates' } },
      { key: 'scheme', label: { mr: 'शासकीय योजना', hi: 'सरकारी योजना', en: 'Government scheme' } },
      { key: 'ration', label: { mr: 'रेशन कार्ड', hi: 'राशन कार्ड', en: 'Ration card' } },
      { key: 'pension', label: { mr: 'निवृत्ती / निराधार वेतन', hi: 'पेंशन', en: 'Pension' } },
      { key: 'other', label: { mr: 'इतर', hi: 'अन्य', en: 'Other' } },
    ],
  },
  {
    id: 'community',
    icon: 'people-outline',
    color: Colors.green,
    soft: Colors.greenSoft,
    title: { mr: 'सामुदायिक विनंत्या', hi: 'सामुदायिक अनुरोध', en: 'Community requests' },
    description: {
      mr: 'रस्ते, पाणी, वीज, स्वच्छता, वस्ती स्तरावरील सुविधा',
      hi: 'सड़क, पानी, बिजली, स्वच्छता, बस्ती स्तर की सुविधाएँ',
      en: 'Roads, water, electricity, sanitation, local facilities',
    },
    subTypes: [
      { key: 'road', label: { mr: 'रस्ता', hi: 'सड़क', en: 'Road' } },
      { key: 'water', label: { mr: 'पाणी पुरवठा', hi: 'जल आपूर्ति', en: 'Water supply' } },
      { key: 'light', label: { mr: 'वीज / पथदिवे', hi: 'बिजली / स्ट्रीट लाइट', en: 'Electricity / street lights' } },
      { key: 'sanitation', label: { mr: 'स्वच्छता / गटार', hi: 'स्वच्छता / नाली', en: 'Sanitation / drainage' } },
      { key: 'other', label: { mr: 'इतर', hi: 'अन्य', en: 'Other' } },
    ],
  },
  {
    id: 'education',
    icon: 'school-outline',
    color: Colors.purple,
    soft: Colors.purpleSoft,
    title: { mr: 'शिक्षण व नोकरी', hi: 'शिक्षा व रोज़गार', en: 'Education & jobs' },
    description: {
      mr: 'शिष्यवृत्ती, प्रवेश मार्गदर्शन, नोकरी, कौशल्य प्रशिक्षण',
      hi: 'छात्रवृत्ति, प्रवेश मार्गदर्शन, नौकरी, कौशल प्रशिक्षण',
      en: 'Scholarships, admissions, jobs, skill training',
    },
    subTypes: [
      { key: 'scholarship', label: { mr: 'शिष्यवृत्ती', hi: 'छात्रवृत्ति', en: 'Scholarship' } },
      { key: 'admission', label: { mr: 'प्रवेश मार्गदर्शन', hi: 'प्रवेश मार्गदर्शन', en: 'Admission guidance' } },
      { key: 'job', label: { mr: 'नोकरी', hi: 'नौकरी', en: 'Job' } },
      { key: 'skill', label: { mr: 'कौशल्य प्रशिक्षण', hi: 'कौशल प्रशिक्षण', en: 'Skill training' } },
      { key: 'other', label: { mr: 'इतर', hi: 'अन्य', en: 'Other' } },
    ],
  },
  {
    id: 'agri',
    icon: 'leaf-outline',
    color: Colors.amber,
    soft: Colors.amberSoft,
    title: { mr: 'शेती व रस्ते मदत', hi: 'खेती व सड़क सहायता', en: 'Farming & roads' },
    description: {
      mr: 'पीक नुकसान मदत, सिंचन, शेत रस्ते, वाहतूक',
      hi: 'फसल नुकसान सहायता, सिंचाई, खेत सड़क, परिवहन',
      en: 'Crop loss relief, irrigation, farm roads, transport',
    },
    subTypes: [
      { key: 'crop_loss', label: { mr: 'पीक नुकसान', hi: 'फसल नुकसान', en: 'Crop loss' } },
      { key: 'irrigation', label: { mr: 'सिंचन', hi: 'सिंचाई', en: 'Irrigation' } },
      { key: 'farm_road', label: { mr: 'शेत रस्ता', hi: 'खेत सड़क', en: 'Farm road' } },
      { key: 'transport', label: { mr: 'वाहतूक', hi: 'परिवहन', en: 'Transport' } },
      { key: 'other', label: { mr: 'इतर', hi: 'अन्य', en: 'Other' } },
    ],
  },
  {
    id: 'health',
    icon: 'medkit-outline',
    color: Colors.red,
    soft: Colors.redSoft,
    title: { mr: 'आरोग्य व्यवस्थापन', hi: 'स्वास्थ्य प्रबंधन', en: 'Healthcare' },
    description: {
      mr: 'प्रमाणपत्र, रुग्णवाहिका, औषध मदत, तातडीची वैद्यकीय सेवा',
      hi: 'प्रमाणपत्र, एम्बुलेंस, दवा सहायता, तत्काल चिकित्सा',
      en: 'Certificates, ambulance, medicine, urgent care',
    },
    subTypes: [
      { key: 'health_cert', label: { mr: 'आरोग्य प्रमाणपत्र', hi: 'स्वास्थ्य प्रमाणपत्र', en: 'Health certificate' } },
      { key: 'treatment', label: { mr: 'उपचार आर्थिक मदत', hi: 'इलाज हेतु आर्थिक मदद', en: 'Treatment financial aid' } },
      { key: 'medicine', label: { mr: 'औषध मदत', hi: 'दवा सहायता', en: 'Medicine help' } },
      { key: 'hospital', label: { mr: 'रुग्णालय दाखल', hi: 'अस्पताल भर्ती', en: 'Hospital admission' } },
      { key: 'other', label: { mr: 'इतर', hi: 'अन्य', en: 'Other' } },
    ],
  },
];

export const getService = (id: string | undefined) => SERVICES.find((s) => s.id === id);

export const AREAS: AreaId[] = ['omerga', 'lohara', 'murum'];

export const STATUS_STYLE: Record<RequestStatus, { color: string; bg: string; icon: IconName }> = {
  registered: { color: Colors.blue, bg: Colors.blueSoft, icon: 'document-text-outline' },
  approved: { color: Colors.purple, bg: Colors.purpleSoft, icon: 'shield-checkmark-outline' },
  in_progress: { color: Colors.primaryDark, bg: Colors.primarySoft, icon: 'construct-outline' },
  resolved: { color: Colors.green, bg: Colors.greenSoft, icon: 'checkmark-circle-outline' },
  rejected: { color: Colors.red, bg: Colors.redSoft, icon: 'close-circle-outline' },
};

/** Normal forward path of a request, used to draw the progress timeline. */
export const STATUS_FLOW: RequestStatus[] = ['registered', 'approved', 'in_progress', 'resolved'];

export const isOpen = (s: RequestStatus) => s !== 'resolved' && s !== 'rejected';

/** Health requests skip the area operator and go straight to the admin as urgent. */
export const isUrgentService = (s: ServiceId) => s === 'health';
