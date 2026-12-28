import '@/global.css';

import { Platform } from 'react-native';

export const Brand = {
  name: '1nest',
  tagline: 'EVERY NEED AT ONE PLACE',
  operator: 'Roitra Micon Company',
  city: 'Ambikapur',
  primary: '#D97706',       // Amber / Gold (ribbon & "1")
  primarySoft: '#FEF3C7',
  secondary: '#15803D',     // Forest / Emerald (nest & map)
  secondarySoft: '#DCFCE7',
  ink: '#0F172A',           // Deep slate ("NEST" wordmark)
} as const;

export const Colors = {
  light: {
    text: '#0F172A',
    background: '#F8FAFC',
    surface: '#FFFFFF',
    backgroundElement: '#F1F5F9',
    backgroundSelected: '#FEF3C7',
    textSecondary: '#475569',
    border: '#E2E8F0',
    primary: '#D97706',
    secondary: '#15803D',
    danger: '#DC2626',
  },
  dark: {
    text: '#F8FAFC',
    background: '#0B1120',
    surface: '#111827',
    backgroundElement: '#1E293B',
    backgroundSelected: '#334155',
    textSecondary: '#94A3B8',
    border: '#1F2937',
    primary: '#F59E0B',
    secondary: '#22C55E',
    danger: '#F87171',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
