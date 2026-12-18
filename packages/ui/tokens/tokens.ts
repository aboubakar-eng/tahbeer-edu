/**
 * @module packages/ui/tokens/tokens
 * الرموز التصميمية الدلالية الموحدة لنظام تصميم تحبير 2.0 (Tahbeer Emerald).
 */

export const TAHBEER_COLOR_PALETTE = {
  primaryEmerald: '#064E3B',
  deepNavy: '#0F172A',
  warmIvory: '#FAF9F6',
  white: '#FFFFFF',
  mutedGold: '#C5A46D',
  slateGray: '#64748B',
} as const;

export const TAHBEER_TYPOGRAPHY = {
  heading: '"Readex Pro", "Cairo", system-ui, sans-serif',
  body: '"IBM Plex Sans Arabic", "Cairo", system-ui, sans-serif',
  mono: '"Cairo", "IBM Plex Sans Arabic", "IBM Plex Mono", system-ui, sans-serif',
  scale: {
    h1: { size: '1.875rem', lineHeight: '2.375rem', weight: '700' },
    h2: { size: '1.5rem', lineHeight: '2rem', weight: '700' },
    h3: { size: '1.25rem', lineHeight: '1.75rem', weight: '600' },
    h4: { size: '1.0625rem', lineHeight: '1.5rem', weight: '600' },
    body: { size: '0.9375rem', lineHeight: '1.6', weight: '400' },
    small: { size: '0.8125rem', lineHeight: '1.4', weight: '500' },
    monoMetric: { size: '0.875rem', lineHeight: '1.25rem', weight: '500' },
  },
} as const;

export const TAHBEER_SPACING_SCALE = {
  xs: '0.25rem',  // 4px
  sm: '0.5rem',   // 8px
  md: '0.75rem',  // 12px
  lg: '1rem',     // 16px
  xl: '1.5rem',   // 24px
  '2xl': '2rem',  // 32px
  '3xl': '3rem',  // 48px
} as const;

export const TAHBEER_RADII = {
  sm: '0.375rem', // 6px
  md: '0.5rem',   // 8px
  lg: '0.75rem',  // 12px
  xl: '1rem',     // 16px
} as const;

export const TAHBEER_CONTROL_HEIGHTS = {
  sm: '2.25rem', // 36px
  md: '2.5rem',  // 40px
  lg: '2.75rem', // 44px
} as const;

export const TAHBEER_BREAKPOINTS = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1440px',
} as const;

export type TahbeerThemeMode = 'light' | 'dark';
