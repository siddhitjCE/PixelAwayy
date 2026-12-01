"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, X } from "lucide-react";
import { STUDIO_PALETTE } from "@/lib/palette";

interface ColorPaletteProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

const DEFAULT_RECENT = [
  STUDIO_PALETTE[5],
  STUDIO_PALETTE[7],
  STUDIO_PALETTE[9],
  STUDIO_PALETTE[12],
  STUDIO_PALETTE[0],
];

export function ColorPalette({
  selectedColor,
  onSelectColor,
}: ColorPaletteProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentColors, setRecentColors] = useState<string[]>(DEFAULT_RECENT);
  const mobileWrapRef = useRef<HTMLDivElement | null>(null);

  // Track recent colors cleanly whenever a color is chosen
  function handlePick(color: string, closeDrawer = false) {
    const normalized = color.toUpperCase();
    onSelectColor(normalized);
    setRecentColors((prev) => {
      const filtered = prev.filter((c) => c.toUpperCase() !== normalized);
      return [normalized, ...filtered].slice(0, 5);
    });
    if (closeDrawer) {
      setDrawerOpen(false);
    }
  }

  // Dismiss mobile palette drawer on outside click or Escape
  useEffect(() => {
    if (!drawerOpen) return;
    function onPointerDown(e: PointerEvent) {
      if (
        mobileWrapRef.current &&
        !mobileWrapRef.current.contains(e.target as Node)
      ) {
        setDrawerOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        setDrawerOpen(false);
      }
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [drawerOpen]);

  return (
    <>
      {/* Desktop Palette Bar */}
      <div className="hidden max-w-full flex-wrap items-center gap-1.5 py-0.5 sm:flex">
        {STUDIO_PALETTE.map((swatch) => (
          <button
            key={swatch}
            type="button"
            onClick={() => handlePick(swatch)}
            aria-label={`Color ${swatch}`}
            className={`calm-transition h-6 w-6 shrink-0 rounded-lg border ${
              selectedColor.toUpperCase() === swatch.toUpperCase()
                ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                : "border-[var(--border-soft)] hover:scale-105"
            }`}
            style={{ backgroundColor: swatch }}
          />
        ))}

        <label
          className="calm-transition flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]"
          title="Custom color"
        >
          <input
            type="color"
            value={selectedColor}
            onChange={(e) => handlePick(e.target.value)}
            className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
          />
          {selectedColor}
        </label>
      </div>

      {/* Mobile Compact Recent Strip + Collapsible Palette Drawer */}
      <div className="relative flex items-center gap-2 sm:hidden" ref={mobileWrapRef}>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          aria-expanded={drawerOpen}
          className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-primary)]"
          title="Open color palette"
        >
          <span
            className="h-4 w-4 rounded-md border border-black/15"
            style={{ backgroundColor: selectedColor }}
          />
          <ChevronUp
            className={`h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-200 ${
              drawerOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="flex items-center gap-1.5">
          {recentColors.map((swatch) => (
            <button
              key={`recent-${swatch}`}
              type="button"
              onClick={() => handlePick(swatch)}
              aria-label={`Recent color ${swatch}`}
              className={`calm-transition h-6 w-6 shrink-0 rounded-lg border ${
                selectedColor.toUpperCase() === swatch.toUpperCase()
                  ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                  : "border-[var(--border-soft)]"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>

        {drawerOpen && (
          <div
            role="dialog"
            aria-label="Color palette"
            className="animate-gentle-in absolute bottom-12 left-0 z-30 w-[min(calc(100vw-2rem),320px)] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-3.5 shadow-[var(--shadow-float)]"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--ink-primary)]">
                Palette
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                aria-label="Close palette"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {STUDIO_PALETTE.map((swatch) => (
                <button
                  key={`drawer-${swatch}`}
                  type="button"
                  onClick={() => handlePick(swatch, true)}
                  aria-label={`Color ${swatch}`}
                  className={`calm-transition aspect-square w-full rounded-lg border ${
                    selectedColor.toUpperCase() === swatch.toUpperCase()
                      ? "scale-105 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                      : "border-[var(--border-soft)]"
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>

            <label className="mt-3 flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3 py-1.5 font-mono text-xs text-[var(--ink-secondary)]">
              <span>Custom</span>
              <span className="flex items-center gap-2">
                <span>{selectedColor}</span>
                <input
                  type="color"
                  value={selectedColor}
                  onChange={(e) => handlePick(e.target.value)}
                  className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
              </span>
            </label>
          </div>
        )}
      </div>
    </>
  );
}
