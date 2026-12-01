"use client";

import {
  ChevronLeft,
  ChevronRight,
  Hand,
  Loader2,
  Pause,
  Pencil,
  Pipette,
  Play,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import { STUDIO_PALETTE } from "@/lib/palette";
import type { ToolMode } from "@/components/canvas/studioUtils";

export const REPLAY_SPEEDS = [
  { label: "Slow", ms: 900 },
  { label: "Gentle", ms: 480 },
  { label: "Brisk", ms: 240 },
] as const;

interface StudioBottomDockProps {
  replayOpen: boolean;
  replayPlaying: boolean;
  replayTurn: number;
  maxTurn: number;
  replaySpeedMs: number;
  replayAuthor: string | null;
  onToggleReplayPlay: () => void;
  onRestartReplay: () => void;
  onScrubReplay: (turn: number) => void;
  onChangeReplaySpeed: (ms: number) => void;
  onCloseReplay: () => void;
  tool: ToolMode;
  onSelectTool: (tool: ToolMode) => void;
  selectedColor: string;
  onSelectColor: (color: string) => void;
  stagedCount: number;
  pixelsPerTurn: number;
  isMyTurn: boolean;
  hasPartner: boolean;
  submitting: boolean;
  onUndoStaged: () => void;
  onClearStaged: () => void;
  onSubmitTurn: () => void;
}

export function StudioBottomDock({
  replayOpen,
  replayPlaying,
  replayTurn,
  maxTurn,
  replaySpeedMs,
  replayAuthor,
  onToggleReplayPlay,
  onRestartReplay,
  onScrubReplay,
  onChangeReplaySpeed,
  onCloseReplay,
  tool,
  onSelectTool,
  selectedColor,
  onSelectColor,
  stagedCount,
  pixelsPerTurn,
  isMyTurn,
  hasPartner,
  submitting,
  onUndoStaged,
  onClearStaged,
  onSubmitTurn,
}: StudioBottomDockProps) {
  if (replayOpen) {
    return (
      <div className="animate-gentle-in z-20 flex flex-wrap items-center justify-center gap-3 border-t border-[#E6DFD5]/85 bg-[#FFFDF9]/92 px-4 py-3.5 backdrop-blur-md sm:gap-4 sm:px-6">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleReplayPlay}
            className="calm-transition flex items-center gap-1.5 rounded-xl bg-[#2B2824] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F3B36]"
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
            onClick={() => onScrubReplay(Math.max(0, replayTurn - 1))}
            disabled={replayTurn <= 0}
            className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 p-2 text-[#6E675F] hover:bg-[#FAF7F2] disabled:opacity-40"
            title="Previous turn"
            aria-label="Previous turn"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onScrubReplay(Math.min(maxTurn, replayTurn + 1))}
            disabled={replayTurn >= maxTurn}
            className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 p-2 text-[#6E675F] hover:bg-[#FAF7F2] disabled:opacity-40"
            title="Next turn"
            aria-label="Next turn"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onRestartReplay}
            className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 p-2 text-[#6E675F] hover:bg-[#FAF7F2]"
            title="Restart replay"
            aria-label="Restart replay"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={maxTurn}
            value={replayTurn}
            onChange={(e) => onScrubReplay(Number(e.target.value))}
            className="w-40 accent-[#2B2824] sm:w-64"
            aria-label="Replay turn scrubber"
          />
          <span className="font-mono text-xs text-[#6E675F]">
            Turn {replayTurn} / {maxTurn}
            {replayAuthor ? ` · ${replayAuthor}` : ""}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2]/85 p-0.5">
          {REPLAY_SPEEDS.map((speed) => (
            <button
              key={speed.label}
              type="button"
              onClick={() => onChangeReplaySpeed(speed.ms)}
              className={`calm-transition rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                replaySpeedMs === speed.ms
                  ? "bg-white text-[#2B2824] shadow-xs"
                  : "text-[#6E675F] hover:text-[#2B2824]"
              }`}
            >
              {speed.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onCloseReplay}
          className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
        >
          Back to Studio
        </button>
      </div>
    );
  }

  return (
    <footer className="z-20 border-t border-[#E6DFD5]/85 bg-[#FFFDF9]/92 px-4 py-3 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        {/* Tools */}
        <div className="flex items-center gap-1 rounded-2xl border border-[#E6DFD5] bg-[#FAF7F2]/90 p-1">
          <button
            type="button"
            onClick={() => onSelectTool("draw")}
            className={`calm-transition flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
              tool === "draw"
                ? "bg-white text-[#2B2824] shadow-xs"
                : "text-[#6E675F] hover:text-[#2B2824]"
            }`}
            title="Draw (B)"
          >
            <Pencil className="h-3.5 w-3.5" />
            Paint
          </button>
          <button
            type="button"
            onClick={() => onSelectTool("pan")}
            className={`calm-transition flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
              tool === "pan"
                ? "bg-white text-[#2B2824] shadow-xs"
                : "text-[#6E675F] hover:text-[#2B2824]"
            }`}
            title="Pan (H or hold Space)"
          >
            <Hand className="h-3.5 w-3.5" />
            Pan
          </button>
          <button
            type="button"
            onClick={() => onSelectTool("eyedropper")}
            className={`calm-transition flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
              tool === "eyedropper"
                ? "bg-white text-[#2B2824] shadow-xs"
                : "text-[#6E675F] hover:text-[#2B2824]"
            }`}
            title="Eyedropper (I)"
          >
            <Pipette className="h-3.5 w-3.5" />
            Pick
          </button>
        </div>

        {/* Palette Swatches */}
        <div className="flex max-w-full items-center gap-1.5 overflow-x-auto py-0.5 sm:flex-wrap sm:overflow-visible">
          {STUDIO_PALETTE.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => onSelectColor(swatch)}
              aria-label={`Color ${swatch}`}
              className={`calm-transition h-6 w-6 shrink-0 rounded-lg border ${
                selectedColor.toUpperCase() === swatch.toUpperCase()
                  ? "scale-110 border-[#2B2824] ring-2 ring-[#2B2824]/20"
                  : "border-[#DDD5C9] hover:scale-105"
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}

          <label
            className="calm-transition flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-2 font-mono text-[11px] text-[#6E675F] hover:border-[#C8BFB2]"
            title="Custom color"
          >
            <input
              type="color"
              value={selectedColor}
              onChange={(e) => onSelectColor(e.target.value.toUpperCase())}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            {selectedColor}
          </label>
        </div>

        {/* Turn Commit Controls */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-[#6E675F]">
            {stagedCount} / {pixelsPerTurn}
          </span>

          {stagedCount > 0 && (
            <>
              <button
                type="button"
                onClick={onUndoStaged}
                className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 p-2 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
                title="Undo staged pixel (Ctrl+Z)"
                aria-label="Undo staged pixel"
              >
                <Undo2 className="h-4 w-4" />
              </button>

              {stagedCount > 1 && (
                <button
                  type="button"
                  onClick={onClearStaged}
                  className="calm-transition rounded-xl border border-[#E6DFD5] bg-white/80 p-2 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#9E3A40]"
                  title="Clear staged pixels (Esc)"
                  aria-label="Clear staged pixels"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </>
          )}

          <button
            type="button"
            disabled={!isMyTurn || stagedCount === 0 || submitting}
            onClick={onSubmitTurn}
            className="calm-transition flex items-center gap-2 rounded-xl bg-[#2B2824] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F3B36] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {isMyTurn
              ? `Place ${stagedCount || ""} Pixel${stagedCount === 1 ? "" : "s"}`
              : hasPartner
                ? "Waiting for turn"
                : "Waiting for partner"}
          </button>
        </div>
      </div>
    </footer>
  );
}
