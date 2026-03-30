// Global design system for native look

export type ThemeMode = 'light' | 'dark';

// Premium dark palette (deep blue / purple with yellow accent)
const premiumDarkColors = {
  primary: '#FACC15',
  primaryDark: '#EAB308',
  primaryLight: '#FACC1533',
  secondary: '#FACC15',
  success: '#FACC15',
  error: '#EF4444',
  errorLight: '#EF444422',
  warning: '#F59E0B',
  disabled: '#4B5563',
  background: '#0B1026',
  backgroundSecondary: '#0F173A',
  backgroundTertiary: '#141B4D',
  surface: '#121A3A',
  surfaceSecondary: '#0F1730',
  text: '#E2E8F0',
  textPrimary: '#F8FAFC',
  textSecondary: '#A5B4FC',
  textTertiary: '#7C8CB5',
  border: '#1F2A50',
  separator: '#1A2346',
  overlay: 'rgba(10, 12, 30, 0.55)',
  shadowColor: '#000',
  gradientStart: '#0B1026',
  gradientMid: '#0F173A',
  gradientEnd: '#141B4D',
};

const darkColors = premiumDarkColors;
const lightColors = {
  ...premiumDarkColors,
  background: '#F8FAFC',
  backgroundSecondary: '#EEF2FF',
  backgroundTertiary: '#E2E8F0',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F5F9',
  text: '#0F172A',
  textPrimary: '#111827',
  textSecondary: '#334155',
  textTertiary: '#64748B',
  border: '#CBD5E1',
  separator: '#E2E8F0',
  overlay: 'rgba(15, 23, 42, 0.3)',
  gradientStart: '#F8FAFC',
  gradientMid: '#EEF2FF',
  gradientEnd: '#E2E8F0',
};

let currentMode: ThemeMode = 'dark';
export const theme = {
  // Colors (premium dark palette)
  colors: { ...premiumDarkColors },
  
  // Typography (SF Pro for iOS, Roboto for Android)
  typography: {
    // Headings
    h1: {
      fontSize: 34,
      fontWeight: '700' as '700',
      lineHeight: 41,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    h2: {
      fontSize: 28,
      fontWeight: '700' as '700',
      lineHeight: 34,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    h3: {
      fontSize: 22,
      fontWeight: '600' as '600',
      lineHeight: 28,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    h4: {
      fontSize: 20,
      fontWeight: '600' as '600',
      lineHeight: 25,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    
    // Main text
    body: {
      fontSize: 17,
      fontWeight: '400' as '400',
      lineHeight: 22,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    bodySmall: {
      fontSize: 15,
      fontWeight: '400' as '400',
      lineHeight: 20,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    
    // Additional text
    caption: {
      fontSize: 13,
      fontWeight: '400' as '400',
      lineHeight: 18,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    footnote: {
      fontSize: 13,
      fontWeight: '400' as '400',
      lineHeight: 18,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    
    // Buttons and labels
    button: {
      fontSize: 17,
      fontWeight: '600' as '600',
      lineHeight: 22,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
    label: {
      fontSize: 15,
      fontWeight: '600' as '600',
      lineHeight: 20,
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    },
  },
  
  // Spacing and sizes
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  
  // Border radius
  borderRadius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    round: 999, // Fully round buttons
  },
  
  // Shadows (iOS-style)
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 4,
      elevation: 2,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 8,
      elevation: 4,
    },
    xl: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.16,
      shadowRadius: 16,
      elevation: 8,
    },
  },
  
  // Animations
  animation: {
    duration: {
      fast: 150,
      normal: 250,
      slow: 400,
    },
    easing: {
      ease: 'ease',
      easeIn: 'ease-in',
      easeOut: 'ease-out',
      spring: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    },
  },
  
  // Responsive breakpoints
  breakpoints: {
    mobile: 0,
    tablet: 768,
    desktop: 1024,
  },
};

// Utility for adaptive sizes
export const getResponsiveValue = (width: number, mobile: any, tablet?: any, desktop?: any) => {
  if (width >= theme.breakpoints.desktop && desktop !== undefined) return desktop;
  if (width >= theme.breakpoints.tablet && tablet !== undefined) return tablet;
  return mobile;
};

// Theme mode controls (mutates theme.colors in place for compatibility)
type Listener = (mode: ThemeMode) => void;
const listeners = new Set<Listener>();

export const getThemeMode = () => currentMode;

export const setThemeMode = (mode: ThemeMode) => {
  if (mode === currentMode) return;
  currentMode = mode;
  const palette = mode === 'dark' ? darkColors : lightColors;
  // mutate keys in place so existing imports see updates
  Object.keys(theme.colors).forEach((k: any) => {
    // @ts-ignore
    if (palette[k] !== undefined) theme.colors[k] = (palette as any)[k];
  });
  listeners.forEach(l => l(currentMode));
};

export const onThemeModeChange = (listener: Listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
