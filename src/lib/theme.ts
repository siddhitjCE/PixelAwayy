export type ThemeId = "linen" | "mist" | "dusk";

export interface ThemeOption {
  id: ThemeId;
  label: string;
  orbTop: string;
  orbBottom: string;
}

export const THEME_STORAGE_KEY = "pixelaway:theme";
export const DEFAULT_THEME: ThemeId = "linen";

export const THEMES: ThemeOption[] = [
  {
    id: "linen",
    label: "Sunlit Linen",
    orbTop: "#F6E7CF",
    orbBottom: "#D97757",
  },
  {
    id: "mist",
    label: "Misty Meadow",
    orbTop: "#DFECE5",
    orbBottom: "#4F8070",
  },
  {
    id: "dusk",
    label: "Starlit Dusk",
    orbTop: "#272D45",
    orbBottom: "#E5987E",
  },
];

export function isValidTheme(value: unknown): value is ThemeId {
  return value === "linen" || value === "mist" || value === "dusk";
}

export function getStoredTheme(): ThemeId {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidTheme(raw) ? raw : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function applyThemeToDocument(theme: ThemeId): void {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = theme;
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage failures in private browsing
    }
  }
}
