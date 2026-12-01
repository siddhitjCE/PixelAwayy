"use client";

import { useEffect, useMemo } from "react";
import { Play, Sparkles, X } from "lucide-react";
import { formatRelativeTime } from "@/lib/format";
import type { PixelHistoryDTO, ProfileDTO } from "@/types/pixelaway";

interface TurnActivityGroup {
  turnNumber: number;
  authorName: string;
  authorColor: string;
  createdAt: string;
  colors: string[];
  points: Array<{ x: number; y: number }>;
}

interface TurnActivityPanelProps {
  open: boolean;
  onClose: () => void;
  history: PixelHistoryDTO[];
  currentUser: ProfileDTO;
  partner: ProfileDTO | null;
  latestPartnerTurnNumber: number | null;
  highlightLastTurn: boolean;
  onToggleHighlightLastTurn: () => void;
  onFocusPoints: (points: Array<{ x: number; y: number }>) => void;
  onReplayFromTurn: (turnNumber: number) => void;
}

export function TurnActivityPanel({
  open,
  onClose,
  history,
  currentUser,
  partner,
  latestPartnerTurnNumber,
  highlightLastTurn,
  onToggleHighlightLastTurn,
  onFocusPoints,
  onReplayFromTurn,
}: TurnActivityPanelProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const turns = useMemo(() => {
    const grouped = new Map<number, TurnActivityGroup>();

    for (const entry of history) {
      let group = grouped.get(entry.turn_number);
      if (!group) {
        const isSelf = entry.placed_by === currentUser.id;
        const isPartner = Boolean(partner && entry.placed_by === partner.id);
        group = {
          turnNumber: entry.turn_number,
          authorName: isSelf
            ? "You"
            : isPartner
              ? partner!.display_name
              : "Artist",
          authorColor: isSelf
            ? currentUser.avatar_color
            : isPartner
              ? partner!.avatar_color
              : "#8C847A",
          createdAt: entry.created_at,
          colors: [],
          points: [],
        };
        grouped.set(entry.turn_number, group);
      }

      group.points.push({ x: entry.x, y: entry.y });
      if (!group.colors.includes(entry.color) && group.colors.length < 4) {
        group.colors.push(entry.color);
      }
    }

    return Array.from(grouped.values()).sort(
      (a, b) => b.turnNumber - a.turnNumber
    );
  }, [history, currentUser, partner]);

  if (!open) return null;

  return (
    <aside
      aria-label="Turn activity"
      className="animate-gentle-in absolute right-4 top-4 z-20 flex max-h-[calc(100%-2rem)] w-72 flex-col overflow-hidden rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] shadow-[var(--shadow-float)] backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
        <div>
          <h2 className="text-xs font-semibold text-[var(--ink-primary)]">
            Turn Activity
          </h2>
          <p className="text-[11px] text-[var(--ink-secondary)]">
            {turns.length} {turns.length === 1 ? "turn" : "turns"} recorded
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="calm-transition rounded-xl p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
          aria-label="Close turn activity"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {latestPartnerTurnNumber !== null && (
        <div className="border-b border-[var(--border-subtle)] px-3 py-2">
          <button
            type="button"
            onClick={onToggleHighlightLastTurn}
            className={`calm-transition flex w-full items-center justify-between rounded-xl border px-3 py-1.5 text-xs font-medium ${
              highlightLastTurn
                ? "border-[var(--badge-active-border)] bg-[var(--badge-active-bg)] text-[var(--badge-active-ink)]"
                : "border-[var(--border-soft)] bg-[var(--bg-paper)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Spotlight {partner?.display_name ?? "partner"}&apos;s last turn
            </span>
            <span className="text-[10px]">
              {highlightLastTurn ? "On" : "Off"}
            </span>
          </button>
        </div>
      )}

      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {turns.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-[var(--ink-muted)]">
            No turns placed yet.
          </p>
        ) : (
          turns.map((turn) => {
            const isLatestPartner =
              latestPartnerTurnNumber !== null &&
              turn.turnNumber === latestPartnerTurnNumber;

            return (
              <div
                key={turn.turnNumber}
                className={`calm-transition group flex items-center justify-between gap-2 rounded-2xl border px-2.5 py-2 ${
                  isLatestPartner
                    ? "border-[var(--badge-active-border)] bg-[var(--badge-active-bg)]/60"
                    : "border-transparent hover:border-[var(--border-soft)] hover:bg-[var(--bg-paper)]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onFocusPoints(turn.points)}
                  className="min-w-0 flex-1 text-left"
                  title="Jump to this turn on the sheet"
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: turn.authorColor }}
                    />
                    <span className="truncate text-xs font-medium text-[var(--ink-primary)]">
                      {turn.authorName}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                      T{turn.turnNumber}
                    </span>
                    {isLatestPartner && (
                      <span className="rounded-full bg-[var(--badge-active-bg)] px-1.5 py-0.5 text-[9px] font-medium text-[var(--badge-active-ink)]">
                        Last
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    {turn.points.length}{" "}
                    {turn.points.length === 1 ? "pixel" : "pixels"} ·{" "}
                    {formatRelativeTime(turn.createdAt)}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <div className="flex items-center gap-0.5">
                    {turn.colors.map((c) => (
                      <span
                        key={`${turn.turnNumber}-${c}`}
                        className="h-3 w-3 rounded-[4px] border border-black/10"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onReplayFromTurn(turn.turnNumber)}
                    className="calm-transition rounded-lg p-1 text-[var(--ink-muted)] opacity-60 hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)] group-hover:opacity-100"
                    title={`Replay from turn ${turn.turnNumber}`}
                    aria-label={`Replay from turn ${turn.turnNumber}`}
                  >
                    <Play className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
