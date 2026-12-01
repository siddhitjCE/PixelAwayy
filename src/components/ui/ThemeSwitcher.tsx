"use client";

import { useTheme } from "@/components/ui/ThemeProvider";
import { THEMES, type ThemeId } from "@/lib/theme";
import { getSoundEnabled, playPickChime } from "@/lib/calmAudio";

interface ThemeSwitcherProps {
  compact?: boolean;
}

export function ThemeSwitcher({ compact = false }: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();

  function handleSelect(id: ThemeId) {
    if (id === theme) return;
    setTheme(id);
    if (getSoundEnabled()) {
      playPickChime(true);
    }
  }

  return (
    <div
      role="group"
      aria-label="Theme"
      className="inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] p-1 shadow-[var(--shadow-xs)] backdrop-blur-md"
    >
      {THEMES.map((option) => {
        const active = theme === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => handleSelect(option.id)}
            aria-pressed={active}
            title={option.label}
            className={`calm-transition flex items-center gap-1.5 rounded-full text-xs font-medium ${
              compact ? "px-2 py-1" : "px-2.5 py-1"
            } ${
              active
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs ring-1 ring-[var(--border-soft)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <span
              className="h-3 w-3 shrink-0 rounded-full ring-1 ring-black/10"
              style={{
                background: `linear-gradient(135deg, ${option.orbTop} 48%, ${option.orbBottom} 100%)`,
              }}
            />
            {!compact && (
              <span className="hidden sm:inline">{option.label}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
