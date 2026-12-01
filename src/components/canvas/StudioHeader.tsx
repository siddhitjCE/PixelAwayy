"use client";

import Link from "next/link";
import { ArrowLeft, Check, Copy, History, Play, RefreshCw } from "lucide-react";
import { StudioSettingsMenu } from "@/components/canvas/StudioSettingsMenu";
import { isDarkHex } from "@/components/canvas/studioUtils";
import type { RealtimeStatus } from "@/hooks/useArtworkStudio";
import type { ArtworkDetailDTO, ProfileDTO } from "@/types/pixelaway";

function AvatarDot({
  profile,
  online,
}: {
  profile: ProfileDTO;
  online?: boolean;
}) {
  const initial = (profile.display_name.trim()[0] ?? "A").toUpperCase();
  const darkAvatar = isDarkHex(profile.avatar_color);

  return (
    <span
      className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold"
      style={{
        backgroundColor: profile.avatar_color,
        color: darkAvatar ? "#FFFDF9" : "#2B2824",
      }}
      title={online ? `${profile.display_name} is here` : profile.display_name}
    >
      {initial}
      {online && (
        <span
          className="animate-breathe absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[var(--bg-paper)] bg-[var(--accent-sage)]"
          aria-label="Partner is online"
        />
      )}
    </span>
  );
}

interface StudioHeaderProps {
  artwork: ArtworkDetailDTO;
  currentUser: ProfileDTO;
  partner: ProfileDTO | null;
  partnerOnline: boolean;
  realtimeStatus: RealtimeStatus;
  onRefreshArtwork: () => void;
  isMyTurn: boolean;
  copiedInvite: boolean;
  onCopyInvite: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  activityOpen: boolean;
  onToggleActivity: () => void;
  turnLimitDraft: number;
  onChangeTurnLimitDraft: (val: number) => void;
  showStudioMenu: boolean;
  onToggleStudioMenu: () => void;
  onCloseStudioMenu: () => void;
  savingTurnLimit: boolean;
  onSaveTurnLimit: () => void;
  replayOpen: boolean;
  onToggleReplay: () => void;
  onExportPng: () => void;
}

export function StudioHeader({
  artwork,
  currentUser,
  partner,
  partnerOnline,
  realtimeStatus,
  onRefreshArtwork,
  isMyTurn,
  copiedInvite,
  onCopyInvite,
  soundEnabled,
  onToggleSound,
  activityOpen,
  onToggleActivity,
  turnLimitDraft,
  onChangeTurnLimitDraft,
  showStudioMenu,
  onToggleStudioMenu,
  onCloseStudioMenu,
  savingTurnLimit,
  onSaveTurnLimit,
  replayOpen,
  onToggleReplay,
  onExportPng,
}: StudioHeaderProps) {
  let turnLabel = "Waiting for partner";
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
      {/* Left: Navigation & Canvas Title */}
      <div className="flex items-center gap-3">
        <Link
          href="/arts"
          className="calm-transition flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Canvases
        </Link>

        <h1 className="max-w-[160px] truncate text-sm font-semibold text-[var(--ink-primary)] sm:max-w-xs sm:text-base">
          {artwork.title}
        </h1>
      </div>

      {/* Center: Unified Two-Player Turn Pill */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className={`calm-transition inline-flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-xs font-medium ${turnPillClass}`}
        >
          <div className="flex items-center -space-x-1">
            <AvatarDot profile={currentUser} />
            {partner && <AvatarDot profile={partner} online={partnerOnline} />}
          </div>
          <span className="inline-flex items-center gap-1.5">
            {isMyTurn && (
              <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
            )}
            {turnLabel}
          </span>
        </div>

        {!artwork.partner_id && artwork.invite_code && (
          <button
            type="button"
            onClick={onCopyInvite}
            className="calm-transition flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            {copiedInvite ? (
              <>
                <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
                Invite copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy invite
              </>
            )}
          </button>
        )}

        {realtimeStatus === "reconnecting" && (
          <button
            type="button"
            onClick={onRefreshArtwork}
            className="calm-transition inline-flex items-center gap-1.5 rounded-full border border-[var(--alert-warn-border)] bg-[var(--alert-warn-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--alert-warn-ink)]"
            title="Realtime reconnecting — click to refresh"
          >
            <RefreshCw className="h-3 w-3 animate-spin" />
            Syncing
          </button>
        )}
      </div>

      {/* Right: Turns, Replay, & Unified Studio Menu */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleActivity}
          disabled={artwork.turn_number === 0}
          aria-expanded={activityOpen}
          className={`calm-transition flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium disabled:opacity-40 ${
            activityOpen
              ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]"
              : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          }`}
          title="Turn activity"
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Turns</span>
        </button>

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

        <StudioSettingsMenu
          pixelsPerTurn={artwork.pixels_per_turn}
          turnLimitDraft={turnLimitDraft}
          onChangeTurnLimitDraft={onChangeTurnLimitDraft}
          open={showStudioMenu}
          onToggle={onToggleStudioMenu}
          onClose={onCloseStudioMenu}
          savingTurnLimit={savingTurnLimit}
          onSaveTurnLimit={onSaveTurnLimit}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onExportPng={onExportPng}
        />
      </div>
    </header>
  );
}
