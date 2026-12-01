"use client";

import { useEffect, useRef, useState } from "react";
import {
  Download,
  Loader2,
  Palette,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useTheme } from "@/components/ui/ThemeProvider";
import { getThemeDefinition } from "@/lib/theme";
import { ThemeManagerModal } from "@/components/ui/ThemeManagerModal";

interface StudioSettingsMenuProps {
  pixelsPerTurn: number;
  turnLimitDraft: number;
  onChangeTurnLimitDraft: (val: number) => void;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  savingTurnLimit: boolean;
  onSaveTurnLimit: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onExportPng: () => void;
}

export function StudioSettingsMenu({
  pixelsPerTurn,
  turnLimitDraft,
  onChangeTurnLimitDraft,
  open,
  onToggle,
  onClose,
  savingTurnLimit,
  onSaveTurnLimit,
  soundEnabled,
  onToggleSound,
  onExportPng,
}: StudioSettingsMenuProps) {
  const { theme } = useTheme();
  const currentTheme = getThemeDefinition(theme);
  const [themesOpen, setThemesOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    function onPointerDown(e: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          ref={triggerRef}
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-haspopup="dialog"
          className={`calm-transition flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
            open
              ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
              : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Studio</span>
        </button>

        {open && (
          <div
            role="dialog"
            aria-label="Studio settings"
            className="animate-gentle-in absolute right-0 mt-2 w-72 space-y-4 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-4 shadow-[var(--shadow-float)]"
          >
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[var(--ink-primary)]">
                  Pixels per turn
                </p>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {pixelsPerTurn} max
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                Change how many pixels can be placed in one turn.
              </p>
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="number"
                  min={1}
                  max={100}
                  value={turnLimitDraft}
                  onChange={(e) =>
                    onChangeTurnLimitDraft(
                      Math.min(100, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                  className="w-20 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink-primary)] focus:border-[var(--accent-warm)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingTurnLimit}
                  onClick={onSaveTurnLimit}
                  className="calm-transition flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60"
                >
                  {savingTurnLimit && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Update
                </button>
              </div>
            </div>

            <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  setThemesOpen(true);
                }}
                className="calm-transition flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
              >
                <span className="flex items-center gap-2">
                  <Palette className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  Theme
                </span>
                <span className="flex items-center gap-1.5 text-[11px] text-[var(--ink-secondary)]">
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                    style={{
                      background: `linear-gradient(135deg, ${currentTheme.preview.orbTop} 45%, ${currentTheme.preview.orbBottom} 100%)`,
                    }}
                  />
                  {currentTheme.name}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleSound}
                className="calm-transition flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
              >
                <span className="flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                  )}
                  Gentle sounds
                </span>
                <span className="text-[11px] text-[var(--ink-secondary)]">
                  {soundEnabled ? "On" : "Off"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExportPng();
                  onClose();
                }}
                className="calm-transition flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
              >
                <span className="flex items-center gap-2">
                  <Download className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
                  Download PNG
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      <ThemeManagerModal
        open={themesOpen}
        onClose={() => setThemesOpen(false)}
      />
    </>
  );
}
