"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  applyThemeToDocument,
  DEFAULT_THEME,
  getStoredTheme,
  isValidTheme,
  THEME_STORAGE_KEY,
  type ThemeId,
} from "@/lib/theme";
import { FestiveBackdrop } from "@/components/ui/FestiveBackdrop";
import { LakesideBackdrop } from "@/components/ui/LakesideBackdrop";
import { CanvasTransitionProvider } from "@/components/ui/CanvasTransitionProvider";

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (next: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    const initial = getStoredTheme();
    setThemeState(initial);
    applyThemeToDocument(initial);

    function onStorage(e: StorageEvent) {
      if (e.key === THEME_STORAGE_KEY && isValidTheme(e.newValue)) {
        setThemeState(e.newValue);
        document.documentElement.dataset.theme = e.newValue;
      }
    }

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((next: ThemeId) => {
    setThemeState(next);
    applyThemeToDocument(next);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <CanvasTransitionProvider>
        {theme === "yuletide" && <FestiveBackdrop />}
        {theme === "lakeside" && <LakesideBackdrop />}
        {children}
      </CanvasTransitionProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
