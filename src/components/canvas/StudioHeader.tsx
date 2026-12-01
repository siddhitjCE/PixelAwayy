"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Loader2,
  Play,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import type { ArtworkDetailDTO, ProfileDTO } from "@/types/pixelaway";
import type { RecentTurnInfo } from "@/components/canvas/studioUtils";

interface StudioHeaderProps {
  artwork: ArtworkDetailDTO;
  partner: ProfileDTO | null;
  partnerOnline: boolean;
  isMyTurn: boolean;
  copiedInvite: boolean;
  onCopyInvite: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  latestPartnerTurn: RecentTurnInfo | null;
  highlightLastTurn: boolean;
  onToggleHighlightLastTurn: () => void;
  turnLimitDraft: number;
  onChangeTurnLimitDraft: (val: number) => void;
  showTurnSettings: boolean;
  onToggleTurnSettings: () => void;
  onCloseTurnSettings: () => void;
  savingTurnLimit: boolean;
  onSaveTurnLimit: () => void;
  replayOpen: boolean;
  onToggleReplay: () => void;
  onExportPng: () => void;
}

export function StudioHeader({
  artwork,
  partner,
  partnerOnline,
  isMyTurn,
  copiedInvite,
  onCopyInvite,
  soundEnabled,
  onToggleSound,
  latestPartnerTurn,
  highlightLastTurn,
  onToggleHighlightLastTurn,
  turnLimitDraft,
  onChangeTurnLimitDraft,
  showTurnSettings,
  onToggleTurnSettings,
  onCloseTurnSettings,
  savingTurnLimit,
  onSaveTurnLimit,
  replayOpen,
  onToggleReplay,
  onExportPng,
}: StudioHeaderProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Close turn settings popover on outside click or Escape
  useEffect(() => {
    if (!showTurnSettings) return;

    function onPointerDown(e: PointerEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onCloseTurnSettings();
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onCloseTurnSettings();
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showTurnSettings, onCloseTurnSettings]);

  let turnLabel = "Waiting for partner to join";
  let turnPillClass =
    "bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-ink)] border-[var(--badge-neutral-border)]";
  if (isMyTurn) {
    turnLabel = "Your turn";
    turnPillClass =
      "bg-[var(--badge-turn-bg)] text-[var(--badge-turn-ink)] border-[var(--badge-turn-border)]";
  } else if (artwork.partner_id && artwork.current_turn_user_id) {
    turnLabel = `${partner?.display_name ?? "Partner"}'s turn`;
    turnPillClass =
      "bg-[var(--badge-partner-bg)] text-[var(--badge-partner-ink)] border-[var(--badge-partner-border)]";
  }

  return (
    <header className="calm-transition relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-4 py-2.5 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <Link
          href="/arts"
          className="calm-transition flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Canvases
        </Link>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="max-w-[160px] truncate text-sm font-semibold text-[var(--ink-primary)] sm:max-w-xs sm:text-base">
              {artwork.title}
            </h1>
            <span className="hidden font-mono text-xs text-[var(--ink-muted)] sm:inline">
              {artwork.pixel_count} px
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[var(--ink-secondary)]">
            {partner ? (
              <span className="flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    partnerOnline ? "animate-breathe" : "opacity-65"
                  }`}
                  style={{
                    backgroundColor: partnerOnline
                      ? "var(--accent-sage)"
                      : partner.avatar_color,
                  }}
                />
                {partner.display_name}
                {partnerOnline ? " is here" : ""}
              </span>
            ) : (
              <span>No partner yet</span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${turnPillClass}`}
        >
          {isMyTurn && (
            <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
          )}
          {turnLabel}
        </span>

        {!artwork.partner_id && artwork.invite_code && (
          <button
            type="button"
            onClick={onCopyInvite}
            className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            {copiedInvite ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                Invite copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy invite link
              </>
            )}
          </button>
        )}

        {latestPartnerTurn && !replayOpen && (
          <button
            type="button"
            onClick={onToggleHighlightLastTurn}
            className={`calm-transition flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium ${
              highlightLastTurn
                ? "border-[var(--badge-active-border)] bg-[var(--badge-active-bg)] text-[var(--badge-active-ink)]"
                : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            }`}
            title={`Highlight ${partner?.display_name ?? "partner"}'s last turn (${latestPartnerTurn.count} px)`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Last turn</span>
          </button>
        )}

        <ThemeSwitcher compact />

        <button
          type="button"
          onClick={onToggleSound}
          className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
          title={soundEnabled ? "Mute gentle sounds" : "Enable gentle sounds"}
          aria-label={
            soundEnabled ? "Mute gentle sounds" : "Enable gentle sounds"
          }
        >
          {soundEnabled ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
          )}
        </button>

        {/* Turn size control (editable mid-drawing) */}
        <div className="relative" ref={popoverRef}>
          <button
            type="button"
            onClick={onToggleTurnSettings}
            className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
            <span className="font-mono">{artwork.pixels_per_turn}</span> px/turn
          </button>

          {showTurnSettings && (
            <div className="animate-gentle-in absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-4 shadow-[var(--shadow-float)]">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Pixels per turn
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                Change how many pixels can be edited in a single turn.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={turnLimitDraft}
                  onChange={(e) =>
                    onChangeTurnLimitDraft(
                      Math.min(100, Math.max(1, Number(e.target.value) || 1))
                    )
                  }
                  className="w-20 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink-primary)] focus:border-[var(--accent-warm)] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={savingTurnLimit}
                  onClick={onSaveTurnLimit}
                  className="calm-transition flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60"
                >
                  {savingTurnLimit && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Update
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleReplay}
          disabled={artwork.turn_number === 0}
          className={`calm-transition flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium disabled:opacity-40 ${
            replayOpen
              ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
              : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          }`}
        >
          <Play className="h-3.5 w-3.5" />
          Replay
        </button>

        <button
          type="button"
          onClick={onExportPng}
          className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          title="Download PNG"
        >
          <Download className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
          PNG
        </button>
      </div>
    </header>
  );
}
