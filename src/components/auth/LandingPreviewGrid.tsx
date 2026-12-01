"use client";

import { useState } from "react";
import { STUDIO_PALETTE } from "@/lib/palette";
import { getSoundEnabled, playPixelChime, playUndoChime } from "@/lib/calmAudio";

const SEED_PATTERN: Record<string, string> = {
  "4,3": "#6B8F71",
  "5,3": "#6B8F71",
  "6,3": "#9BB89F",
  "3,4": "#6B8F71",
  "4,4": "#9BB89F",
  "5,4": "#E9C46A",
  "6,4": "#6B8F71",
  "7,4": "#9BB89F",
  "4,5": "#D97757",
  "5,5": "#E5987E",
  "6,5": "#D97757",
  "5,6": "#8D5B4C",
  "5,7": "#8D5B4C",
  "5,8": "#8D5B4C",
  "3,8": "#6B8F71",
  "4,8": "#9BB89F",
  "6,8": "#6B8F71",
  "2,9": "#E6DFD5",
  "3,9": "#E6DFD5",
  "4,9": "#E6DFD5",
  "5,9": "#E6DFD5",
  "6,9": "#E6DFD5",
  "7,9": "#E6DFD5",
  "8,9": "#E6DFD5",
};

const QUICK_SWATCHES = [
  STUDIO_PALETTE[5],
  STUDIO_PALETTE[7],
  STUDIO_PALETTE[9],
  STUDIO_PALETTE[12],
  STUDIO_PALETTE[16],
  STUDIO_PALETTE[0],
];

export function LandingPreviewGrid() {
  const [cells, setCells] = useState<Record<string, string>>(SEED_PATTERN);
  const [activeColor, setActiveColor] = useState<string>(QUICK_SWATCHES[0]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [recentKey, setRecentKey] = useState<string | null>(null);

  function handleCellClick(x: number, y: number) {
    const key = `${x},${y}`;
    const isRemoving = cells[key] === activeColor;
    const soundOn = getSoundEnabled();

    if (isRemoving) {
      playUndoChime(soundOn);
    } else {
      playPixelChime(x, y, soundOn);
    }

    setCells((prev) => {
      const next = { ...prev };
      if (isRemoving) {
        delete next[key];
      } else {
        next[key] = activeColor;
      }
      return next;
    });

    setRecentKey(key);
    window.setTimeout(() => {
      setRecentKey((curr) => (curr === key ? null : curr));
    }, 450);
  }

  return (
    <div className="paper-surface rounded-3xl p-5">
      <div className="mb-3.5 flex items-center justify-between text-xs text-[var(--ink-secondary)]">
        <span className="font-medium text-[var(--ink-primary)]">
          Shared Canvas Preview
        </span>
        <span>Tap any square</span>
      </div>

      <div
        className="grid gap-[2px] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-preview-well)] p-2"
        style={{ gridTemplateColumns: "repeat(11, minmax(0, 1fr))" }}
        onMouseLeave={() => setHoveredKey(null)}
      >
        {Array.from({ length: 11 * 11 }).map((_, idx) => {
          const x = idx % 11;
          const y = Math.floor(idx / 11);
          const key = `${x},${y}`;
          const color = cells[key] ?? "var(--bg-preview-empty)";
          const isHovered = hoveredKey === key;
          const isRecent = recentKey === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => handleCellClick(x, y)}
              onMouseEnter={() => setHoveredKey(key)}
              aria-label={`Preview pixel ${x},${y}`}
              className={`relative aspect-square w-full rounded-[3px] transition-all duration-300 ease-out focus:outline-none ${
                isRecent
                  ? "scale-95 ring-2 ring-[var(--ink-primary)]/30"
                  : "hover:scale-95"
              }`}
              style={{ backgroundColor: color }}
            >
              {isHovered && cells[key] !== activeColor && (
                <span
                  className="pointer-events-none absolute inset-0 rounded-[3px] opacity-40 transition-opacity duration-200"
                  style={{ backgroundColor: activeColor }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {QUICK_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setActiveColor(swatch)}
              aria-label={`Select color ${swatch}`}
              className={`calm-transition h-6 w-6 rounded-full border ${
                activeColor === swatch
                  ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                  : "border-[var(--border-soft)] hover:scale-105"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <span className="text-xs text-[var(--ink-secondary)]">
          One turn at a time
        </span>
      </div>
    </div>
  );
}
