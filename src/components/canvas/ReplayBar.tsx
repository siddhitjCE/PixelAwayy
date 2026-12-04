"use client";

import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import type { TurnAuthorInfo } from "@/components/canvas/studioUtils";

export const REPLAY_SPEEDS = [
  { label: "1x", ms: 800 },
  { label: "2x", ms: 400 },
  { label: "4x", ms: 200 },
] as const;

interface ReplayBarProps {
  replayPlaying: boolean;
  replayTurn: number;
  maxTurn: number;
  replaySpeedMs: number;
  replayAuthor: TurnAuthorInfo | null;
  onTogglePlay: () => void;
  onRestart: () => void;
  onScrub: (turn: number) => void;
  onChangeSpeed: (ms: number) => void;
  onClose: () => void;
}

export function ReplayBar({
  replayPlaying,
  replayTurn,
  maxTurn,
  replaySpeedMs,
  replayAuthor,
  onTogglePlay,
  onRestart,
  onScrub,
  onChangeSpeed,
  onClose,
}: ReplayBarProps) {
  return (
    <div
      data-snow-ledge
      className="animate-gentle-in calm-transition z-20 flex flex-wrap items-center justify-center gap-3 border-t border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-4 py-3.5 backdrop-blur-md sm:gap-4 sm:px-6"
    >
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onTogglePlay}
          className="calm-transition flex items-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
        >
          {replayPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              Play
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onScrub(Math.max(0, replayTurn - 1))}
          disabled={replayTurn <= 0}
          className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          title="Previous turn"
          aria-label="Previous turn"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onScrub(Math.min(maxTurn, replayTurn + 1))}
          disabled={replayTurn >= maxTurn}
          className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] disabled:opacity-40"
          title="Next turn"
          aria-label="Next turn"
        >
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)]"
          title="Restart replay"
          aria-label="Restart replay"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="range"
          min={0}
          max={maxTurn}
          value={replayTurn}
          onChange={(e) => onScrub(Number(e.target.value))}
          className="w-40 accent-[var(--ink-primary)] sm:w-64"
          aria-label="Replay turn scrubber"
        />
        <span className="font-mono text-xs text-[var(--ink-secondary)]">
          Turn {replayTurn} / {maxTurn}
        </span>

        {replayAuthor && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-primary)]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: replayAuthor.color }}
            />
            {replayAuthor.name}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-0.5">
        {REPLAY_SPEEDS.map((speed) => (
          <button
            key={speed.label}
            type="button"
            onClick={() => onChangeSpeed(speed.ms)}
            className={`calm-transition rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium ${
              replaySpeedMs === speed.ms
                ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)]"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            {speed.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
      >
        Back to Studio
      </button>
    </div>
  );
}
