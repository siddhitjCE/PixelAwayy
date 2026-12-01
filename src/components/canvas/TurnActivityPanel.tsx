"use client";

import { useEffect, useMemo } from "react";
import { X } from "lucide-react";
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
  onFocusPoints: (points: Array<{ x: number; y: number }>) => void;
}

export function TurnActivityPanel({
  open,
  onClose,
  history,
  currentUser,
  partner,
  onFocusPoints,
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

      <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
        {turns.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-[var(--ink-muted)]">
            No turns placed yet.
          </p>
        ) : (
          turns.map((turn) => (
            <button
              key={turn.turnNumber}
              type="button"
              onClick={() => onFocusPoints(turn.points)}
              className="calm-transition flex w-full items-center justify-between gap-2 rounded-2xl border border-transparent px-3 py-2 text-left hover:border-[var(--border-soft)] hover:bg-[var(--bg-paper)]"
            >
              <div className="min-w-0">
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
                </div>
                <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                  {turn.points.length}{" "}
                  {turn.points.length === 1 ? "pixel" : "pixels"} ·{" "}
                  {formatRelativeTime(turn.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {turn.colors.map((c) => (
                  <span
                    key={`${turn.turnNumber}-${c}`}
                    className="h-3 w-3 rounded-[4px] border border-black/10"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </button>
          ))
        )}
      </div>
    </aside>
  );
}
