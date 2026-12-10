"use client";

import { useState, type FormEvent } from "react";
import { X, Loader2 } from "lucide-react";
import { CANVAS_BG_PRESETS } from "@/lib/palette";
import { ModalShell } from "@/components/ui/ModalShell";

interface CreateArtworkModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (artworkId: string, bgColor?: string) => void;
}

const TURN_PRESETS = [1, 3, 5, 10];

export function CreateArtworkModal({
  open,
  onClose,
  onCreated,
}: CreateArtworkModalProps) {
  const [title, setTitle] = useState("");
  const [pixelsPerTurn, setPixelsPerTurn] = useState(1);
  const [bgColor, setBgColor] = useState(CANVAS_BG_PRESETS[0].color);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      onCreated(json.artwork.id, json.artwork.bg_color ?? bgColor);
    } catch {
      setError("Network error while creating canvas");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      disableClose={loading}
      maxWidthClassName="max-w-lg"
    >
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
            New Shared Canvas
          </h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            An open sheet that grows as you draw together.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="calm-transition rounded-xl p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
          aria-label="Close modal"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-2.5 text-sm text-[var(--alert-error-ink)]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            Canvas Title
          </label>
          <input
            type="text"
            required
            maxLength={80}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Sunday Window, Quiet Meadow, etc."
            className="calm-transition w-full rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--accent-warm)] focus:bg-[var(--bg-paper)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus-ring)]"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-[var(--ink-secondary)]">
              Pixels Allowed Per Turn
            </label>
            <span className="text-[11px] text-[var(--ink-muted)]">
              Adjustable anytime mid-drawing
            </span>
          </div>

          <div className="flex items-center gap-2">
            {TURN_PRESETS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setPixelsPerTurn(n)}
                className={`calm-transition rounded-xl border px-3.5 py-2 text-xs font-medium ${
                  pixelsPerTurn === n
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                    : "border-[var(--border-soft)] bg-[var(--bg-input)] text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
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
              className="calm-transition w-20 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3 py-2 font-mono text-xs text-[var(--ink-primary)] focus:border-[var(--accent-warm)] focus:bg-[var(--bg-paper)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--ink-secondary)]">
            Paper Tone
          </label>
          <div className="grid grid-cols-2 gap-2">
            {CANVAS_BG_PRESETS.map((preset) => (
              <button
                key={preset.color}
                type="button"
                onClick={() => setBgColor(preset.color)}
                className={`calm-transition flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs ${
                  bgColor === preset.color
                    ? "border-[var(--ink-primary)] bg-[var(--bg-subtle)] font-medium"
                    : "border-[var(--border-soft)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span
                  className="h-4 w-4 shrink-0 rounded-full border border-[var(--border-strong)]"
                  style={{ backgroundColor: preset.color }}
                />
                <span className="text-[var(--ink-primary)]">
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
            className="calm-transition rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="calm-transition flex items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99] disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Canvas
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
