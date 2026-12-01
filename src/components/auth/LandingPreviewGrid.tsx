"use client";

import { useState } from "react";
import { STUDIO_PALETTE } from "@/lib/palette";
import { getSoundEnabled, playPixelChime, playUndoChime } from "@/lib/calmAudio";

interface PreviewCell {
  color: string;
  author: "You" | "Sam";
}

const SEED_CELLS: Record<string, PreviewCell> = {
  "4,3": { color: "#6B8F71", author: "Sam" },
  "5,3": { color: "#6B8F71", author: "Sam" },
  "6,3": { color: "#9BB89F", author: "You" },
  "3,4": { color: "#6B8F71", author: "Sam" },
  "4,4": { color: "#9BB89F", author: "You" },
  "5,4": { color: "#E9C46A", author: "Sam" },
  "6,4": { color: "#6B8F71", author: "You" },
  "7,4": { color: "#9BB89F", author: "Sam" },
  "4,5": { color: "#D97757", author: "You" },
  "5,5": { color: "#E5987E", author: "Sam" },
  "6,5": { color: "#D97757", author: "You" },
  "5,6": { color: "#8D5B4C", author: "Sam" },
  "5,7": { color: "#8D5B4C", author: "You" },
  "5,8": { color: "#8D5B4C", author: "Sam" },
  "3,8": { color: "#6B8F71", author: "You" },
  "4,8": { color: "#9BB89F", author: "Sam" },
  "6,8": { color: "#6B8F71", author: "You" },
  "2,9": { color: "#E6DFD5", author: "Sam" },
  "3,9": { color: "#E6DFD5", author: "Sam" },
  "4,9": { color: "#E6DFD5", author: "Sam" },
  "5,9": { color: "#E6DFD5", author: "Sam" },
  "6,9": { color: "#E6DFD5", author: "Sam" },
  "7,9": { color: "#E6DFD5", author: "Sam" },
  "8,9": { color: "#E6DFD5", author: "Sam" },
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
  const [cells, setCells] = useState<Record<string, PreviewCell>>(SEED_CELLS);
  const [activeColor, setActiveColor] = useState<string>(QUICK_SWATCHES[0]);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [recentKey, setRecentKey] = useState<string | null>(null);
  const [placedCount, setPlacedCount] = useState(0);

  function handleCellClick(x: number, y: number) {
    const key = `${x},${y}`;
    const existing = cells[key];
    const isRemoving =
      existing?.author === "You" && existing.color === activeColor;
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
        next[key] = { color: activeColor, author: "You" };
      }
      return next;
    });

    if (!isRemoving) {
      setPlacedCount((c) => c + 1);
    }

    setRecentKey(key);
    window.setTimeout(() => {
      setRecentKey((curr) => (curr === key ? null : curr));
    }, 450);
  }

  const hoveredCell = hoveredKey ? cells[hoveredKey] : null;
  const statusText =
    placedCount === 0
      ? "Sam left a bud · Tap to add yours"
      : "You added a mark · One turn at a time";

  return (
    <div className="paper-surface rounded-3xl p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
        <span className="font-medium text-[var(--ink-primary)]">
          Shared Canvas Preview
        </span>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
          <span
            className="animate-breathe h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor:
                placedCount === 0 ? "var(--accent-sage)" : "var(--accent-warm)",
            }}
          />
          {placedCount === 0 ? "Your turn" : "Waiting for Sam"}
        </span>
      </div>

      <div
        className="grid gap-[2px] rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-preview-well)] p-1.5"
        style={{ gridTemplateColumns: "repeat(11, minmax(0, 1fr))" }}
        onMouseLeave={() => setHoveredKey(null)}
      >
        {Array.from({ length: 11 * 11 }).map((_, idx) => {
          const x = idx % 11;
          const y = Math.floor(idx / 11);
          const key = `${x},${y}`;
          const cell = cells[key];
          const color = cell?.color ?? "var(--bg-preview-empty)";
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
              {isHovered && cell?.color !== activeColor && (
                <span
                  className="pointer-events-none absolute inset-0 rounded-[3px] opacity-40 transition-opacity duration-200"
                  style={{ backgroundColor: activeColor }}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {QUICK_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setActiveColor(swatch)}
              aria-label={`Select color ${swatch}`}
              className={`calm-transition h-5 w-5 rounded-full border ${
                activeColor === swatch
                  ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                  : "border-[var(--border-soft)] hover:scale-105"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <span className="truncate text-[11px] text-[var(--ink-secondary)]">
          {hoveredCell ? `Placed by ${hoveredCell.author}` : statusText}
        </span>
      </div>
    </div>
  );
}
