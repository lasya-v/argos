import React, { createContext, useContext, useState } from 'react';

export interface ThemeColors {
  bg: string;
  card: string;
  text: string;
  subtext: string;
  border: string;
  primary: string;
  danger: string;
  success: string;
  warning: string;
  tabBar: string;
}

const lightColors: ThemeColors = {
  bg: '#F3F7FB',
  card: '#FFFFFF',
  text: '#0F172A',
  subtext: '#64748B',
  border: '#E2E8F0',
  primary: '#0F2942',
  danger: '#DC2626',
  success: '#0D9488',
  warning: '#D97706',
  tabBar: '#FFFFFF',
};

const darkColors: ThemeColors = {
  bg: '#0B1120',
  card: '#1E293B',
  text: '#F8FAFC',
  subtext: '#94A3B8',
  border: '#334155',
  primary: '#38BDF8',
  danger: '#EF4444',
  success: '#14B8A6',
  warning: '#F59E0B',
  tabBar: '#0F172A',
};

interface ThemeContextType {
  isDark: boolean;
  toggleTheme: () => void;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextType>({
  isDark: false,
  toggleTheme: () => {},
  colors: lightColors,
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isDark, setIsDark] = useState(false);
  const toggleTheme = () => setIsDark((prev) => !prev);
  const colors = isDark ? darkColors : lightColors;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
