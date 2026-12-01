"use client";

import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  History,
  Play,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";
import { TurnSettingsPopover } from "@/components/canvas/TurnSettingsPopover";
import { isDarkHex, type RecentTurnInfo } from "@/components/canvas/studioUtils";
import type { RealtimeStatus } from "@/hooks/useArtworkStudio";
import type { ArtworkDetailDTO, ProfileDTO } from "@/types/pixelaway";

interface PlayerChipProps {
  profile: ProfileDTO;
  label: string;
  activeTurn: boolean;
  online?: boolean;
}

function PlayerChip({ profile, label, activeTurn, online }: PlayerChipProps) {
  const initial = (profile.display_name.trim()[0] ?? "A").toUpperCase();
  const darkAvatar = isDarkHex(profile.avatar_color);

  return (
    <span
      className={`calm-transition inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-2.5 text-[11px] font-medium ${
        activeTurn
          ? "border-[var(--accent-sage)]/55 bg-[var(--badge-turn-bg)] text-[var(--badge-turn-ink)]"
          : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-secondary)]"
      }`}
      title={online ? `${profile.display_name} is here` : profile.display_name}
    >
      <span
        className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold"
        style={{
          backgroundColor: profile.avatar_color,
          color: darkAvatar ? "#FFFDF9" : "#2B2824",
        }}
      >
        {initial}
        {online && (
          <span
            className="animate-breathe absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[var(--bg-paper)] bg-[var(--accent-sage)]"
            aria-label="Online"
          />
        )}
      </span>
      <span className="max-w-[84px] truncate">{label}</span>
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
  latestPartnerTurn: RecentTurnInfo | null;
  highlightLastTurn: boolean;
  onToggleHighlightLastTurn: () => void;
  activityOpen: boolean;
  onToggleActivity: () => void;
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
  latestPartnerTurn,
  highlightLastTurn,
  onToggleHighlightLastTurn,
  activityOpen,
  onToggleActivity,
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
      <div className="flex flex-wrap items-center gap-3">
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

          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
            <PlayerChip
              profile={currentUser}
              label="You"
              activeTurn={isMyTurn}
            />
            {partner ? (
              <PlayerChip
                profile={partner}
                label={
                  partnerOnline
                    ? `${partner.display_name} · here`
                    : partner.display_name
                }
                activeTurn={
                  !isMyTurn && artwork.current_turn_user_id === partner.id
                }
                online={partnerOnline}
              />
            ) : (
              <span className="inline-flex items-center rounded-full border border-dashed border-[var(--border-strong)] px-2.5 py-0.5 text-[11px] text-[var(--ink-muted)]">
                No partner yet
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* Realtime connection indicator */}
        {realtimeStatus === "reconnecting" ? (
          <button
            type="button"
            onClick={onRefreshArtwork}
            className="calm-transition inline-flex items-center gap-1.5 rounded-full border border-[var(--alert-warn-border)] bg-[var(--alert-warn-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--alert-warn-ink)]"
            title="Realtime reconnecting — click to refresh"
          >
            <RefreshCw className="h-3 w-3 animate-spin" />
            Syncing
          </button>
        ) : (
          <span
            className="hidden items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper)] px-2.5 py-1 text-[11px] text-[var(--ink-muted)] lg:inline-flex"
            title={
              realtimeStatus === "live"
                ? "Realtime sync active"
                : "Connecting to realtime sync"
            }
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                realtimeStatus === "live"
                  ? "bg-[var(--accent-sage)]"
                  : "bg-[var(--ink-muted)] opacity-60"
              }`}
            />
            {realtimeStatus === "live" ? "Live" : "Connecting"}
          </span>
        )}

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

        <TurnSettingsPopover
          pixelsPerTurn={artwork.pixels_per_turn}
          turnLimitDraft={turnLimitDraft}
          onChangeTurnLimitDraft={onChangeTurnLimitDraft}
          open={showTurnSettings}
          onToggle={onToggleTurnSettings}
          onClose={onCloseTurnSettings}
          saving={savingTurnLimit}
          onSave={onSaveTurnLimit}
        />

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
