"use client";

import { useState } from "react";
import { STUDIO_PALETTE } from "@/lib/palette";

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

  function handleCellClick(x: number, y: number) {
    const key = `${x},${y}`;
    setCells((prev) => ({
      ...prev,
      [key]: prev[key] === activeColor ? "#FFFDF9" : activeColor,
    }));
  }

  return (
    <div className="rounded-3xl border border-[#E6DFD5] bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between text-xs text-[#6E675F]">
        <span className="font-medium text-[#2B2824]">Shared Canvas Preview</span>
        <span>Tap any square</span>
      </div>

      <div
        className="grid gap-[2px] rounded-2xl border border-[#E6DFD5] bg-[#EFE9DF] p-2"
        style={{ gridTemplateColumns: "repeat(11, minmax(0, 1fr))" }}
      >
        {Array.from({ length: 11 * 11 }).map((_, idx) => {
          const x = idx % 11;
          const y = Math.floor(idx / 11);
          const key = `${x},${y}`;
          const color = cells[key] ?? "#FFFDF9";
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleCellClick(x, y)}
              aria-label={`Preview pixel ${x},${y}`}
              className="aspect-square w-full rounded-[3px] transition-transform duration-100 hover:scale-95 focus:outline-none"
              style={{ backgroundColor: color }}
            />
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
              className={`h-6 w-6 rounded-full border transition-transform ${
                activeColor === swatch
                  ? "scale-110 border-[#2B2824] ring-2 ring-[#2B2824]/15"
                  : "border-[#E6DFD5] hover:scale-105"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
        <span className="text-xs text-[#6E675F]">One turn at a time</span>
      </div>
    </div>
  );
}
