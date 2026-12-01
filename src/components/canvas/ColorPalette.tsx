"use client";

import { STUDIO_PALETTE } from "@/lib/palette";

interface ColorPaletteProps {
  selectedColor: string;
  onSelectColor: (color: string) => void;
}

export function ColorPalette({
  selectedColor,
  onSelectColor,
}: ColorPaletteProps) {
  return (
    <div className="flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5 sm:flex-wrap sm:overflow-visible">
      {STUDIO_PALETTE.map((swatch) => (
        <button
          key={swatch}
          type="button"
          onClick={() => onSelectColor(swatch)}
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
          onChange={(e) => onSelectColor(e.target.value.toUpperCase())}
          className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
        />
        {selectedColor}
      </label>
    </div>
  );
}
