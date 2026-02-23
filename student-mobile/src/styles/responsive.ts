// Responsive utilities for adaptive design

import { useWindowDimensions, Platform } from 'react-native';
import { theme } from './theme';

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  
  const isMobile = width < theme.breakpoints.tablet;
  const isTablet = width >= theme.breakpoints.tablet && width < theme.breakpoints.desktop;
  const isDesktop = width >= theme.breakpoints.desktop;
  const isWeb = Platform.OS === 'web';
  
  // Maximum content width for large screens
  const getMaxWidth = () => {
    if (isDesktop) return 1200;
    if (isTablet) return 900;
    return width;
  };
  
  // Padding depends on screen size
  const getContainerPadding = () => {
    if (isDesktop) return theme.spacing.xxxl;
    if (isTablet) return theme.spacing.xl;
    return theme.spacing.lg;
  };
  
  // Number of columns for grid
  const getGridColumns = () => {
    if (isDesktop) return 3;
    if (isTablet) return 2;
    return 1;
  };
  
  // Font size with adaptation
  const getScaledFontSize = (baseSize: number) => {
    if (isDesktop) return baseSize * 1.1;
    if (isTablet) return baseSize * 1.05;
    return baseSize;
  };
  
  // Card width for lists
  const getCardWidth = () => {
    if (isDesktop) return '32%';
    if (isTablet) return '48%';
    return '100%';
  };
  
  return {
    width,
    height,
    isMobile,
    isTablet,
    isDesktop,
    isWeb,
    getMaxWidth,
    getContainerPadding,
    getGridColumns,
    getScaledFontSize,
    getCardWidth,
  };
};

// Styles for responsive container
export const getResponsiveContainerStyle = (responsive: ReturnType<typeof useResponsive>) => {
  const containerStyle: any = {
    maxWidth: responsive.getMaxWidth(),
    marginHorizontal: 'auto' as const,
    paddingHorizontal: responsive.getContainerPadding(),
    width: '100%',
  };
  return containerStyle;
};

// Styles for two-column layout
export const getTwoColumnLayoutStyle = (responsive: ReturnType<typeof useResponsive>) => {
  if (responsive.isMobile) {
    return {
      flexDirection: 'column' as const,
      gap: theme.spacing.lg,
    };
  }
  
  return {
    flexDirection: 'row' as const,
    gap: theme.spacing.xxxl,
    alignItems: 'flex-start' as const,
  };
};

// Styles for sidebar layout (25% / 75%)
export const getSidebarLayoutStyle = (responsive: ReturnType<typeof useResponsive>) => {
  const sidebarStyle: any = {
    flex: responsive.isDesktop ? 1 : undefined,
    width: responsive.isDesktop ? undefined : '100%',
    minWidth: responsive.isDesktop ? 250 : undefined,
    maxWidth: responsive.isDesktop ? 350 : undefined,
  };
  
  return {
    main: {
      flex: responsive.isDesktop ? 3 : 1,
      minWidth: 0,
    },
    sidebar: sidebarStyle,
  };
};
