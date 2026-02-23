import React from 'react';
import { Appearance } from 'react-native';
import { ThemeMode, getThemeMode, setThemeMode, onThemeModeChange } from './theme';

export const ThemeModeContext = React.createContext<{
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
}>({ mode: 'light', setMode: () => {} });

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = React.useState<ThemeMode>(getThemeMode());

  React.useEffect(() => {
    const cleanup = onThemeModeChange(setModeState);
    return cleanup as any;
  }, []);

  React.useEffect(() => {
    const scheme = Appearance.getColorScheme();
    if (scheme === 'dark') {
      setThemeMode('dark');
    }
    const listener = Appearance.addChangeListener(({ colorScheme }) => {
      if (colorScheme) setThemeMode(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => listener.remove();
  }, []);

  const setMode = React.useCallback((m: ThemeMode) => setThemeMode(m), []);

  return (
    <ThemeModeContext.Provider value={{ mode, setMode }}>
      {children}
    </ThemeModeContext.Provider>
  );
};

export const useThemeMode = () => React.useContext(ThemeModeContext);
