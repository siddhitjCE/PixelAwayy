"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { STUDIO_PALETTE } from "@/lib/palette";
import { getSoundEnabled, playPixelChime, playUndoChime } from "@/lib/calmAudio";

// Coordinates centered around (0, 0) so expanding the sheet keeps the sprout centered
const SEED_PATTERN: Record<string, string> = {
  "-1,-2": "#6B8F71",
  "0,-2": "#6B8F71",
  "1,-2": "#9BB89F",
  "-2,-1": "#6B8F71",
  "-1,-1": "#9BB89F",
  "0,-1": "#E9C46A",
  "1,-1": "#6B8F71",
  "2,-1": "#9BB89F",
  "-1,0": "#D97757",
  "0,0": "#E5987E",
  "1,0": "#D97757",
  "0,1": "#8D5B4C",
  "0,2": "#8D5B4C",
  "0,3": "#8D5B4C",
  "-2,3": "#6B8F71",
  "-1,3": "#9BB89F",
  "1,3": "#6B8F71",
  "-3,4": "#E6DFD5",
  "-2,4": "#E6DFD5",
  "-1,4": "#E6DFD5",
  "0,4": "#E6DFD5",
  "1,4": "#E6DFD5",
  "2,4": "#E6DFD5",
  "3,4": "#E6DFD5",
};

const QUICK_SWATCHES = [
  STUDIO_PALETTE[5],
  STUDIO_PALETTE[7],
  STUDIO_PALETTE[9],
  STUDIO_PALETTE[12],
  STUDIO_PALETTE[16],
  STUDIO_PALETTE[0],
];

const GRID_RADII = [5, 6, 7] as const; // 11x11, 13x13, 15x15

export function LandingPreviewGrid() {
  const [cells, setCells] = useState<Record<string, string>>(SEED_PATTERN);
  const [activeColor, setActiveColor] = useState<string>(QUICK_SWATCHES[0]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [recentKey, setRecentKey] = useState<string | null>(null);
  const [turnCount, setTurnCount] = useState(0);
  const [radiusIdx, setRadiusIdx] = useState(0);

  const radius = GRID_RADII[radiusIdx];
  const gridSize = radius * 2 + 1;
  const isPlayerOne = turnCount % 2 === 0;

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

    setTurnCount((t) => t + 1);
    setRecentKey(key);
    window.setTimeout(() => {
      setRecentKey((curr) => (curr === key ? null : curr));
    }, 450);
  }

  return (
    <div className="paper-surface rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
        <span className="font-medium text-[var(--ink-primary)]">
          Shared Canvas Preview
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px]">
          <span
            className="h-1.5 w-1.5 rounded-full transition-colors duration-300"
            style={{
              backgroundColor: isPlayerOne ? "#D97757" : "#6B8F71",
            }}
          />
          {turnCount === 0
            ? "Tap any square"
            : isPlayerOne
              ? `Turn ${turnCount + 1} · Player 1`
              : `Turn ${turnCount + 1} · Player 2`}
        </span>
      </div>

      <div
        className="grid gap-[2px] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-preview-well)] p-2 transition-all duration-300"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
        onMouseLeave={() => setHoveredKey(null)}
      >
        {Array.from({ length: gridSize * gridSize }).map((_, idx) => {
          const x = (idx % gridSize) - radius;
          const y = Math.floor(idx / gridSize) - radius;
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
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

        <button
          type="button"
          onClick={() => setRadiusIdx((i) => (i + 1) % GRID_RADII.length)}
          className="calm-transition inline-flex items-center gap-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-input)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          title="Expand preview sheet"
        >
          <Maximize2 className="h-3 w-3" />
          <span className="font-mono">
            {gridSize}×{gridSize}
          </span>
        </button>
      </div>
    </div>
  );
}
