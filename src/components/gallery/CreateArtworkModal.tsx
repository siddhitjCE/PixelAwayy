"use client";

import { useState, type FormEvent } from "react";
import { X, Loader2 } from "lucide-react";
import { CANVAS_BG_PRESETS } from "@/lib/palette";

interface CreateArtworkModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (artworkId: string) => void;
}

const SIZE_PRESETS = [
  { label: "64 × 64", width: 64, height: 64 },
  { label: "128 × 128", width: 128, height: 128 },
  { label: "256 × 256", width: 256, height: 256 },
];

const TURN_PRESETS = [1, 3, 5, 10];

export function CreateArtworkModal({
  open,
  onClose,
  onCreated,
}: CreateArtworkModalProps) {
  const [title, setTitle] = useState("");
  const [width, setWidth] = useState(128);
  const [height, setHeight] = useState(128);
  const [pixelsPerTurn, setPixelsPerTurn] = useState(1);
  const [bgColor, setBgColor] = useState(CANVAS_BG_PRESETS[0].color);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/artworks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          width,
          height,
          pixelsPerTurn,
          bgColor,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to create canvas");
        return;
      }

      setTitle("");
      onCreated(json.artwork.id);
    } catch {
      setError("Network error while creating canvas");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B2824]/35 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-lg rounded-3xl border border-[#E6DFD5] bg-white p-6 shadow-xl sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#2B2824]">
              New Shared Canvas
            </h2>
            <p className="text-xs text-[#6E675F]">
              Start a sheet and invite one partner to draw with you.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-[#6E675F] hover:bg-[#F4EFE7] hover:text-[#2B2824]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-2xl border border-[#C95D63]/30 bg-[#FDF3F3] px-4 py-2.5 text-sm text-[#9E3A40]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6E675F]">
              Canvas Title
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sunday Window, Quiet Meadow, etc."
              className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#2B2824] placeholder:text-[#A49B90] focus:border-[#D97757] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#6E675F]">
                Starting Sheet Size
              </label>
              <span className="text-[11px] text-[#8C847A]">
                Expandable in any direction later
              </span>
            </div>

            <div className="mb-2.5 grid grid-cols-3 gap-2">
              {SIZE_PRESETS.map((preset) => {
                const active = width === preset.width && height === preset.height;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setWidth(preset.width);
                      setHeight(preset.height);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "border-[#2B2824] bg-[#2B2824] text-white"
                        : "border-[#E6DFD5] bg-[#FAF7F2] text-[#2B2824] hover:border-[#C8BFB2]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <span className="mb-1 block text-[11px] text-[#8C847A]">
                  Width (8–1024)
                </span>
                <input
                  type="number"
                  min={8}
                  max={1024}
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value) || 64)}
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#2B2824] focus:border-[#D97757] focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <span className="mb-1 block text-[11px] text-[#8C847A]">
                  Height (8–1024)
                </span>
                <input
                  type="number"
                  min={8}
                  max={1024}
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value) || 64)}
                  className="w-full rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#2B2824] focus:border-[#D97757] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#6E675F]">
                Pixels Allowed Per Turn
              </label>
              <span className="text-[11px] text-[#8C847A]">
                Adjustable anytime mid-drawing
              </span>
            </div>

            <div className="flex items-center gap-2">
              {TURN_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPixelsPerTurn(n)}
                  className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    pixelsPerTurn === n
                      ? "border-[#2B2824] bg-[#2B2824] text-white"
                      : "border-[#E6DFD5] bg-[#FAF7F2] text-[#2B2824] hover:border-[#C8BFB2]"
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={100}
                value={pixelsPerTurn}
                onChange={(e) =>
                  setPixelsPerTurn(
                    Math.min(100, Math.max(1, Number(e.target.value) || 1))
                  )
                }
                aria-label="Custom pixels per turn"
                className="w-20 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#2B2824] focus:border-[#D97757] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#6E675F]">
              Paper Tone
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CANVAS_BG_PRESETS.map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => setBgColor(preset.color)}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition-colors ${
                    bgColor === preset.color
                      ? "border-[#2B2824] bg-[#FAF7F2] font-medium"
                      : "border-[#E6DFD5] hover:border-[#C8BFB2]"
                  }`}
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-[#D4CCC0]"
                    style={{ backgroundColor: preset.color }}
                  />
                  <span className="truncate text-[#2B2824]">
                    {preset.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2.5 text-sm font-medium text-[#6E675F] hover:bg-[#F4EFE7]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-xl bg-[#2B2824] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3F3B36] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Canvas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
