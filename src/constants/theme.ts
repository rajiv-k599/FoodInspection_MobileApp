import '@/global.css';

export const Colors = {
  light: {
    surface1: '#F5F5F2',
    surface2: '#FFFFFF',
    border: '#E4E4DF',
    borderStrong: '#B8B8AF',
    borderAccent: '#2563EB',
    borderDanger: '#D0362F',

    textPrimary: '#14151A',
    textSecondary: '#5B5F6B',
    textMuted: '#8B8F99',
    textDisabled: '#C4C7CE',
    textAccent: '#2563EB',
    textSuccess: '#1E8E5A',
    textWarning: '#B8790A',
    textDanger: '#D0362F',

    bgAccent: '#E8EEFD',
    bgSuccess: '#E4F6EC',
    bgWarning: '#FCF0DC',
    bgDanger: '#FBE6E4',

    fillAccent: '#2563EB',
    fillSuccess: '#1E8E5A',
    fillWarning: '#B8790A',
    fillDanger: '#D0362F',

    onAccent: '#FFFFFF',
    onDanger: '#FFFFFF',
  },
  dark: {
    surface1: '#0B0C0E',
    surface2: '#1A1B1F',
    border: '#2A2C31',
    borderStrong: '#44464C',
    borderAccent: '#5B8DEF',
    borderDanger: '#F16060',

    textPrimary: '#F2F3F5',
    textSecondary: '#A7ABB4',
    textMuted: '#787C86',
    textDisabled: '#4A4D54',
    textAccent: '#5B8DEF',
    textSuccess: '#4ADE80',
    textWarning: '#F5A623',
    textDanger: '#F16060',

    bgAccent: 'rgba(91,141,239,0.16)',
    bgSuccess: 'rgba(74,222,128,0.14)',
    bgWarning: 'rgba(245,166,35,0.16)',
    bgDanger: 'rgba(241,96,96,0.16)',

    fillAccent: '#3B6FE0',
    fillSuccess: '#22C55E',
    fillWarning: '#F5A623',
    fillDanger: '#EF4444',

    onAccent: '#FFFFFF',
    onDanger: '#FFFFFF',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const FontFamily = {
  display: 'ArchivoBlack_400Regular',
  mono: 'SpaceMono_400Regular',
  monoBold: 'SpaceMono_700Bold',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 12,
  large: 16,
  pill: 999,
} as const;

export const MaxContentWidth = 480;
