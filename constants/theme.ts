export const colors = {
  // Backgrounds
  bg:          '#04030A',
  surface:     '#0F0E22',
  surfaceMid:  '#141330',
  surfaceHigh: '#181730',

  // Accent — purple
  accent:      '#6B5CF8',
  accentText:  '#FFFFFF',

  // Status
  red:         '#FF4B4B',
  redSoft:     'rgba(255,75,75,0.15)',
  yellow:      '#FFD600',
  blue:        '#4A9EFF',
  gold:        '#FFB800',

  // Text
  textPrimary:   '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.55)',
  textMuted:     'rgba(255,255,255,0.30)',

  // Borders
  border:       'rgba(255,255,255,0.07)',
  borderBright: 'rgba(255,255,255,0.14)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radius = {
  sm:   8,
  md:   12,
  lg:   16,
  xl:   24,
  xxl:  32,
  full: 999,
};

export const shadow = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  accent: {
    shadowColor: '#6B5CF8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
};
