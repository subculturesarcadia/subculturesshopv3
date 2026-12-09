import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AestheticId } from '../domain/types';

interface ThemeContextValue {
  theme: AestheticId;
  setThemeOnly: (next: AestheticId) => void;
  switchTheme: (next: AestheticId) => void;
}

const STORAGE_KEY = 'subcultures_active_theme';
const VALID_THEMES: AestheticId[] = ['y2k', 'alternative', 'fairy'];
const HOMEPAGE_ROUTES: Record<AestheticId, string> = {
  y2k: '/y2k',
  alternative: '/alternative',
  fairy: '/fairy',
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): AestheticId {
  try {
    const val = window.localStorage.getItem(STORAGE_KEY) as AestheticId | null;
    if (val && VALID_THEMES.includes(val)) return val;
  } catch {
    // Ignore storage access errors
  }
  return 'y2k';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<AestheticId>(() => readStoredTheme());
  const location = useLocation();
  const navigate = useNavigate();

  // Sync theme if user directly enters one of the 3 themed homepages
  useEffect(() => {
    if (location.pathname === '/y2k') {
      setTheme('y2k');
    } else if (location.pathname === '/alternative' || location.pathname === '/goth') {
      setTheme('alternative');
    } else if (location.pathname === '/fairy') {
      setTheme('fairy');
    }
  }, [location.pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const setThemeOnly = useCallback((next: AestheticId) => {
    setTheme(next);
  }, []);

  /**
   * Blueprint §4.5:
   * - On a themed homepage (/y2k, /alternative, /fairy), switching themes navigates
   *   to the equivalent themed homepage.
   * - On any shared page (/shop, /faq, /checkout, /order-questionnaire, etc.),
   *   switching themes changes the visual skin ONLY without navigating away or resetting state.
   */
  const switchTheme = useCallback(
    (next: AestheticId) => {
      setTheme(next);
      const isThemedHomepage =
        location.pathname === '/y2k' ||
        location.pathname === '/alternative' ||
        location.pathname === '/fairy';
      if (isThemedHomepage) {
        const target = HOMEPAGE_ROUTES[next];
        if (location.pathname !== target) {
          navigate(target);
        }
      }
    },
    [location.pathname, navigate],
  );

  return (
    <ThemeContext.Provider value={{ theme, setThemeOnly, switchTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}
