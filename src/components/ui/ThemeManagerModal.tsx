"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Palette, Plus, Sparkles, X } from "lucide-react";
import { ModalShell } from "@/components/ui/ModalShell";
import { useTheme } from "@/components/ui/ThemeProvider";
import {
  THEME_COLLECTIONS,
  THEMES,
  type ThemeCollection,
  type ThemeId,
} from "@/lib/theme";
import { getSoundEnabled, playPickChime } from "@/lib/calmAudio";

interface ThemeManagerModalProps {
  open: boolean;
  onClose: () => void;
}

export function ThemeManagerModal({ open, onClose }: ThemeManagerModalProps) {
  const { theme, setTheme } = useTheme();
  const [collection, setCollection] = useState<"All" | ThemeCollection>("All");

  const showCollectionTabs = THEMES.length > 4;

  const visibleThemes = useMemo(() => {
    if (!showCollectionTabs || collection === "All") return THEMES;
    return THEMES.filter((item) => item.collection === collection);
  }, [collection, showCollectionTabs]);

  function handleEquip(id: ThemeId) {
    if (id !== theme) {
      setTheme(id);
      if (getSoundEnabled()) {
        playPickChime(true);
      }
    }
  }

  const spanCustomBanner = visibleThemes.length % 2 === 0;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      maxWidthClassName="max-w-2xl"
    >
      <div className="mb-5 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-2.5 text-[var(--accent-warm)]">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink-primary)]">
              Studio Themes
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Choose the atmosphere around your workspace. Your artwork paper
              stays true for both players.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="calm-transition rounded-xl p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
          aria-label="Close themes"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Collection Tabs (shown once more themes are added) */}
      {showCollectionTabs && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          {THEME_COLLECTIONS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCollection(tab)}
              className={`calm-transition rounded-full border px-3 py-1 text-xs font-medium ${
                collection === tab
                  ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
                  : "border-[var(--border-soft)] bg-[var(--bg-input)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      )}

      {/* Theme Cosmetic Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleThemes.map((item) => {
          const equipped = theme === item.id;
          const isFestive = item.id === "yuletide";
          const isLakeside = item.id === "lakeside";

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleEquip(item.id)}
              aria-pressed={equipped}
              className={`calm-transition group flex flex-col overflow-hidden rounded-2xl border text-left ${
                equipped
                  ? "border-[var(--accent-warm)] ring-2 ring-[var(--accent-focus-ring)]"
                  : "border-[var(--border-soft)] hover:border-[var(--border-strong)]"
              } bg-[var(--bg-surface)]`}
            >
              {/* Miniature Cosmetic Scene Preview */}
              <div
                className="relative flex h-24 w-full items-center justify-between gap-3 overflow-hidden p-3.5"
                style={{
                  background: isFestive
                    ? "linear-gradient(135deg, #0D1923 0%, #153639 55%, #1D2B3A 100%)"
                    : isLakeside
                      ? "linear-gradient(180deg, #EED097 0%, #D9E5DC 52%, #7AA79B 100%)"
                      : item.preview.canvas,
                }}
              >
                {isLakeside && (
                  <>
                    <div
                      className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70 mix-blend-multiply"
                      style={{
                        backgroundImage:
                          "url('/themes/lakeside-backdrop.webp')",
                      }}
                    />
                    <span
                      className="animate-campfire pointer-events-none absolute bottom-2 right-3 h-2 w-2 rounded-full bg-[#CE7249]"
                      style={{
                        boxShadow: "0 0 10px 3px rgba(244, 184, 96, 0.8)",
                      }}
                    />
                  </>
                )}
                {isFestive && (
                  <>
                    {/* Mini fairy lights + animated preview snowfall */}
                    <div className="pointer-events-none absolute inset-x-0 top-1 flex justify-around px-3">
                      {["#F6D27A", "#E26456", "#68B98C", "#8AD1E2", "#F6D27A", "#E26456"].map(
                        (c, i) => (
                          <span
                            key={`p-bulb-${i}`}
                            className="animate-twinkle h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: c,
                              animationDelay: `${i * 0.45}s`,
                              boxShadow: `0 0 6px ${c}`,
                            }}
                          />
                        )
                      )}
                    </div>
                    <div className="pointer-events-none absolute inset-0 overflow-hidden">
                      {[14, 34, 58, 78, 90].map((left, idx) => (
                        <span
                          key={`p-snow-${left}`}
                          className="animate-preview-snow absolute top-0 h-1 w-1 rounded-full bg-white/85"
                          style={{
                            left: `${left}%`,
                            animationDelay: `${idx * 0.85}s`,
                            animationDuration: `${3.4 + (idx % 3) * 0.9}s`,
                          }}
                        />
                      ))}
                    </div>
                  </>
                )}

                <div
                  className="relative z-10 flex h-full flex-1 flex-col justify-between rounded-xl border p-2.5 shadow-xs"
                  style={{
                    backgroundColor: item.preview.paper,
                    borderColor: `${item.preview.ink}1F`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="h-2 w-12 rounded-full opacity-80"
                      style={{ backgroundColor: item.preview.ink }}
                    />
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.preview.sage }}
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-3.5 w-3.5 rounded-[4px]"
                      style={{ backgroundColor: item.preview.accent }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-[4px]"
                      style={{ backgroundColor: item.preview.sage }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-[4px]"
                      style={{ backgroundColor: item.preview.subtle }}
                    />
                  </div>
                </div>

                {equipped ? (
                  <span
                    className="relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold shadow-xs"
                    style={{
                      backgroundColor: item.preview.ink,
                      color: item.preview.paper,
                    }}
                  >
                    <Check className="h-3 w-3" />
                    Active
                  </span>
                ) : (
                  item.badge && (
                    <span
                      className={`relative z-10 inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-xs ${
                        isLakeside
                          ? "border-[#222B26]/15 bg-[#FCF8F0]/88 text-[#8A4A2D]"
                          : "border-white/20 bg-black/30 text-[#F6D27A]"
                      }`}
                    >
                      <Sparkles className="h-2.5 w-2.5" />
                      {item.badge}
                    </span>
                  )
                )}
              </div>

              {/* Theme Metadata */}
              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      {item.name}
                    </span>
                    <span className="rounded-full border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                      {item.collection}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {item.tagline}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
                  <span>{item.creator}</span>
                  <div className="flex items-center gap-1">
                    {[
                      item.preview.canvas,
                      item.preview.paper,
                      item.preview.accent,
                      item.preview.sage,
                    ].map((swatch, idx) => (
                      <span
                        key={`${item.id}-sw-${idx}`}
                        className="h-2.5 w-2.5 rounded-full border border-black/10"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Create Your Own Theme -> Coming Soon Page */}
        <Link
          href="/themes/custom"
          onClick={onClose}
          className={`calm-transition group flex rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-input)] p-4 hover:border-[var(--accent-warm)] hover:bg-[var(--bg-subtle)] ${
            spanCustomBanner
              ? "sm:col-span-2 flex-col justify-between gap-3 sm:flex-row sm:items-center"
              : "flex-col justify-between"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2.5 text-[var(--ink-secondary)] group-hover:text-[var(--accent-warm)]">
              <Plus className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Create Your Own Theme
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Design and equip custom sky washes, paper tones, and palettes.
              </p>
            </div>
          </div>

          <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-[var(--badge-active-border)] bg-[var(--badge-active-bg)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--badge-active-ink)]">
            <Sparkles className="h-2.5 w-2.5" />
            Coming soon
          </span>
        </Link>
      </div>
    </ModalShell>
  );
}
