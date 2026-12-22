/**
 * App-wide design tokens. Change colors here to re-brand the whole app.
 */

export const Colors = {
  primary: '#E8590C', // saffron
  primaryDark: '#C2410C',
  primarySoft: '#FFF1E6',
  navy: '#1E3A5F',
  navySoft: '#E8EEF6',
  green: '#15803D',
  greenSoft: '#E7F6EC',
  red: '#DC2626',
  redDark: '#B91C1C',
  redSoft: '#FDECEC',
  amber: '#B45309',
  amberSoft: '#FEF3C7',
  blue: '#1D4ED8',
  blueSoft: '#E0E9FF',
  purple: '#7C3AED',
  purpleSoft: '#F1EAFE',
  gray: '#64748B',
  graySoft: '#F1F5F9',

  background: '#FAF6F1',
  surface: '#FFFFFF',
  border: '#F0E9E1',
  text: '#1F2937',
  textMuted: '#6B7280',
  textOnPrimary: '#FFFFFF',
} as const;

export const Fonts = {
  regular: 'NotoSansDevanagari_400Regular',
  medium: 'NotoSansDevanagari_500Medium',
  semibold: 'NotoSansDevanagari_600SemiBold',
  bold: 'NotoSansDevanagari_700Bold',
} as const;

export type FontWeight = keyof typeof Fonts;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/** Gradient stops (top-left → bottom-right). Typed `as const` so expo-linear-gradient accepts them. */
export const Gradients = {
  saffron: ['#FF9A3C', '#F2650F', '#D9480F'],
  saffronSoft: ['#FFF7EF', '#FFEBDB'],
  navy: ['#2B5288', '#1E3A5F', '#132741'],
  red: ['#F25555', '#DC2626', '#B91C1C'],
  green: ['#22A55A', '#15803D'],
  gold: ['#FFE08A', '#FDBA74', '#F97316'],
  sheen: ['rgba(255,255,255,0.28)', 'rgba(255,255,255,0)'],
} as const;

export const Shadow = {
  card: {
    shadowColor: '#7C4A1E',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  raised: {
    shadowColor: '#7C4A1E',
    shadowOpacity: 0.14,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;

/** Coloured glow under a gradient button / card. */
export const glow = (color: string) => ({
  shadowColor: color,
  shadowOpacity: 0.35,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 6,
});
