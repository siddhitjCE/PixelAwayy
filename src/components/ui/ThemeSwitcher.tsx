"use client";

import { useState } from "react";
import { ChevronDown, Palette } from "lucide-react";
import { useTheme } from "@/components/ui/ThemeProvider";
import { getThemeDefinition } from "@/lib/theme";
import { ThemeManagerModal } from "@/components/ui/ThemeManagerModal";

interface ThemeSwitcherProps {
  compact?: boolean;
}

export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const current = getThemeDefinition(theme);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={`Theme: ${current.name}`}
        className={`calm-transition inline-flex items-center gap-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] text-xs font-medium text-[var(--ink-primary)] shadow-[var(--shadow-xs)] backdrop-blur-md hover:border-[var(--border-strong)] hover:bg-[var(--bg-paper)] ${
          compact ? "px-2.5 py-1.5" : "px-3 py-1.5"
        }`}
      >
        <span
          className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10"
          style={{
            background: `linear-gradient(135deg, ${current.preview.orbTop} 45%, ${current.preview.orbBottom} 100%)`,
          }}
        />
        {compact ? (
          <Palette className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
        ) : (
          <>
            <span>Themes</span>
            <span className="hidden text-[var(--ink-muted)] sm:inline">·</span>
            <span className="hidden text-[var(--ink-secondary)] sm:inline">
              {current.name}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          </>
        )}
      </button>

      <ThemeManagerModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
