import type { Localized } from '@/types';

/**
 * MLA profile shown on the landing page and the "About the MLA" screen.
 * Name, role and bio text live in i18n/strings.ts (mlaName, mlaRole, aboutBody).
 *
 * Photo: assets/images/mla.png (replace the file to change it).
 */
export const MLA: { photo?: number; works: Localized[] } = {
  photo: require('@/assets/images/mla.png'),
  works: [
    {
      mr: 'मतदारसंघात १२० किमी ग्रामीण रस्त्यांचे डांबरीकरण',
      hi: 'निर्वाचन क्षेत्र में १२० किमी ग्रामीण सड़कों का डामरीकरण',
      en: '120 km of rural roads tarred across the constituency',
    },
    {
      mr: '४५ गावांना जलजीवन मिशनद्वारे नळपाणी पुरवठा',
      hi: '४५ गाँवों में जल जीवन मिशन से नल-जल आपूर्ति',
      en: 'Tap water to 45 villages under Jal Jeevan Mission',
    },
    {
      mr: 'ओमरगा उपजिल्हा रुग्णालयात नवीन ICU कक्ष',
      hi: 'उमरगा उपजिला अस्पताल में नया ICU कक्ष',
      en: 'New ICU ward at Omerga sub-district hospital',
    },
    {
      mr: '८,५०० शेतकऱ्यांना पीक नुकसान भरपाई मिळवून दिली',
      hi: '८,५०० किसानों को फसल नुकसान मुआवज़ा दिलाया',
      en: 'Crop-loss compensation secured for 8,500 farmers',
    },
  ],
};
