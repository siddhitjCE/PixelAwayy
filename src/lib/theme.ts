export type ThemeId = "linen" | "mist" | "dusk" | "yuletide" | "lakeside";

export type ThemeCollection = "Daylight" | "Botanical" | "Night Sky" | "Seasonal";

export interface ThemePreviewPalette {
  canvas: string;
  paper: string;
  subtle: string;
  ink: string;
  accent: string;
  sage: string;
  orbTop: string;
  orbBottom: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  collection: ThemeCollection;
  tagline: string;
  creator: string;
  badge?: string;
  preview: ThemePreviewPalette;
}

export const THEME_STORAGE_KEY = "pixelaway:theme";
export const DEFAULT_THEME: ThemeId = "linen";

export const THEME_COLLECTIONS: Array<"All" | ThemeCollection> = [
  "All",
  "Daylight",
  "Botanical",
  "Night Sky",
  "Seasonal",
];

export const THEMES: ThemeDefinition[] = [
  {
    id: "linen",
    name: "Sunlit Linen",
    collection: "Daylight",
    tagline: "Warm morning parchment with soft ochre light and terracotta ink.",
    creator: "Studio Collection",
    preview: {
      canvas: "#FAF7F2",
      paper: "#FFFDF9",
      subtle: "#F2ECE3",
      ink: "#2B2824",
      accent: "#D97757",
      sage: "#5B7B65",
      orbTop: "#F6E7CF",
      orbBottom: "#D97757",
    },
  },
  {
    id: "mist",
    name: "Misty Meadow",
    collection: "Botanical",
    tagline: "Cool dew-washed linen with sea-glass haze and deep pine contrast.",
    creator: "Studio Collection",
    preview: {
      canvas: "#EEF3F0",
      paper: "#FAFCFB",
      subtle: "#E3ECE7",
      ink: "#1F2D27",
      accent: "#4F8070",
      sage: "#5E81AC",
      orbTop: "#DFECE5",
      orbBottom: "#4F8070",
    },
  },
  {
    id: "dusk",
    name: "Starlit Dusk",
    collection: "Night Sky",
    tagline: "Quiet twilight navy with distant starlight and moonlit cream.",
    creator: "Studio Collection",
    preview: {
      canvas: "#141824",
      paper: "#1D2232",
      subtle: "#242A3D",
      ink: "#F2EDE4",
      accent: "#E5987E",
      sage: "#8AB094",
      orbTop: "#272D45",
      orbBottom: "#E5987E",
    },
  },
  {
    id: "yuletide",
    name: "Yuletide Snowfall",
    collection: "Seasonal",
    tagline:
      "Animated snowfall, northern aurora, twinkling fairy lights, and candlelit pine.",
    creator: "Holiday Edition",
    badge: "Animated",
    preview: {
      canvas: "#0E1A24",
      paper: "#172632",
      subtle: "#1E303D",
      ink: "#F7F2E8",
      accent: "#D95D4C",
      sage: "#5E9B78",
      orbTop: "#E8C67A",
      orbBottom: "#C94E43",
    },
  },
  {
    id: "lakeside",
    name: "Lakeside Hearth",
    collection: "Botanical",
    tagline:
      "Misty alpine lake, warm sunset hills, cabin chimney smoke, and shared campfire glow.",
    creator: "Scenic Edition",
    badge: "Animated",
    preview: {
      canvas: "#D6E2DD",
      paper: "#FCF8F0",
      subtle: "#EFE9DC",
      ink: "#222B26",
      accent: "#CE7249",
      sage: "#4E7B68",
      orbTop: "#ECC37B",
      orbBottom: "#4E7B68",
    },
  },
];

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function isValidTheme(value: unknown): value is ThemeId {
  return (
    value === "linen" ||
    value === "mist" ||
    value === "dusk" ||
    value === "yuletide" ||
    value === "lakeside"
  );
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
