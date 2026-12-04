"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { isDarkHex } from "@/components/canvas/studioUtils";

const SKY_PRESETS = [
  { label: "Warm Sun", color: "#F6EFE4" },
  { label: "Morning Fog", color: "#E6EFEA" },
  { label: "Rose Horizon", color: "#F4E7E4" },
  { label: "Twilight", color: "#181E2E" },
];

const PAPER_PRESETS = [
  { label: "Cream", color: "#FFFDF9" },
  { label: "Soft Linen", color: "#F5EFE6" },
  { label: "Mist", color: "#F4F8F6" },
  { label: "Midnight", color: "#23293D" },
];

export default function CustomThemeComingSoonPage() {
  const router = useRouter();
  const [skyColor, setSkyColor] = useState(SKY_PRESETS[2].color);
  const [paperColor, setPaperColor] = useState(PAPER_PRESETS[0].color);

  const darkPaper = isDarkHex(paperColor);
  const previewInk = darkPaper ? "#F2EDE4" : "#2B2824";

  function handleBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  return (
    <main className="bg-calm-wash flex min-h-screen items-center justify-center px-6 py-12">
      <div className="paper-surface animate-gentle-in relative z-10 w-full max-w-md rounded-3xl p-7 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleBack}
            className="calm-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <ThemeSwitcher />
        </div>

        <div className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-[var(--badge-active-border)] bg-[var(--badge-active-bg)] px-3 py-1 text-xs font-medium text-[var(--badge-active-ink)]">
          <Sparkles className="h-3.5 w-3.5" />
          Coming soon
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)]">
          Custom Themes
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          Soon you&apos;ll be able to craft, save, and share your own sky wash
          and paper tones. Here&apos;s a quiet taste of how it will feel:
        </p>

        {/* Interactive Mood Preview */}
        <div
          className="calm-transition mt-6 rounded-2xl border border-[var(--border-soft)] p-5"
          style={{ backgroundColor: skyColor }}
        >
          <div
            className="calm-transition rounded-2xl border p-4 shadow-sm"
            style={{
              backgroundColor: paperColor,
              borderColor: `${previewInk}1F`,
              color: previewInk,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Sunday Window</span>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: "#6B8F71" }}
              />
            </div>
            <div className="mt-3 flex items-center gap-1.5">
              {["#D97757", "#E9C46A", "#6B8F71", "#5E81AC"].map((c) => (
                <span
                  key={c}
                  className="h-4 w-4 rounded-[4px]"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4">
          <div>
            <span className="mb-2 block text-[11px] font-medium text-[var(--ink-muted)]">
              Sky tone
            </span>
            <div className="flex items-center gap-2">
              {SKY_PRESETS.map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => setSkyColor(preset.color)}
                  title={preset.label}
                  aria-label={`Sky ${preset.label}`}
                  className={`calm-transition h-6 w-6 rounded-full border ${
                    skyColor === preset.color
                      ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                      : "border-[var(--border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: preset.color }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-[11px] font-medium text-[var(--ink-muted)]">
              Paper tone
            </span>
            <div className="flex items-center gap-2">
              {PAPER_PRESETS.map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => setPaperColor(preset.color)}
                  title={preset.label}
                  aria-label={`Paper ${preset.label}`}
                  className={`calm-transition h-6 w-6 rounded-full border ${
                    paperColor === preset.color
                      ? "scale-110 border-[var(--ink-primary)] ring-2 ring-[var(--ink-primary)]/20"
                      : "border-[var(--border-strong)] hover:scale-105"
                  }`}
                  style={{ backgroundColor: preset.color }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
