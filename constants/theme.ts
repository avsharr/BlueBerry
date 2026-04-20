// Дизайн-система VitalMind — цвета, отступы, радиусы, типографика

import { useColorScheme } from 'react-native';

export const lightColors = {
  primary: '#534AB7',
  primaryLight: '#EEEDFE',
  teal: '#1D9E75',
  tealLight: '#E1F5EE',
  amber: '#BA7517',
  amberLight: '#FAEEDA',
  coral: '#D85A30',
  coralLight: '#FAECE7',
  bg: '#F5F4F0',
  card: '#FFFFFF',
  border: '#D3D1C7',
  textPrimary: '#2C2C2A',
  textSecondary: '#5F5E5A',
  textMuted: '#888780',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

export const darkColors: typeof lightColors = {
  primary: '#7D73E6',
  primaryLight: '#2A2540',
  teal: '#3FBF93',
  tealLight: '#1A2E26',
  amber: '#E0933A',
  amberLight: '#3A2D1A',
  coral: '#F07B50',
  coralLight: '#3A241D',
  bg: '#131311',
  card: '#1E1E1C',
  border: '#33322E',
  textPrimary: '#F5F4F0',
  textSecondary: '#BEBCB3',
  textMuted: '#888780',
  overlay: 'rgba(0, 0, 0, 0.7)',
};

export type ThemeColors = typeof lightColors;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const typography = {
  h1: { fontSize: 32, fontWeight: '700' as const, lineHeight: 38 },
  h2: { fontSize: 24, fontWeight: '700' as const, lineHeight: 30 },
  h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 26 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 22 },
  bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  label: { fontSize: 14, fontWeight: '500' as const, lineHeight: 18 },
  tiny: { fontSize: 11, fontWeight: '500' as const, lineHeight: 14 },
} as const;

export function useThemeColors(): ThemeColors {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkColors : lightColors;
}
