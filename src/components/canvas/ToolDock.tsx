"use client";

import { Hand, Loader2, Pencil, Pipette, Trash2, Undo2 } from "lucide-react";
import type { ToolMode } from "@/components/canvas/studioUtils";

interface ToolButtonsProps {
  tool: ToolMode;
  onSelectTool: (tool: ToolMode) => void;
}

export function ToolButtons({ tool, onSelectTool }: ToolButtonsProps) {
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-1">
      <button
        type="button"
        onClick={() => onSelectTool("draw")}
        className={`calm-transition flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
          tool === "draw"
            ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
            ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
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
            ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-[var(--shadow-xs)]"
            : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        }`}
        title="Eyedropper (I)"
      >
        <Pipette className="h-3.5 w-3.5" />
        Pick
      </button>
    </div>
  );
}

interface TurnCommitControlsProps {
  stagedCount: number;
  pixelsPerTurn: number;
  isMyTurn: boolean;
  hasPartner: boolean;
  submitting: boolean;
  onUndoStaged: () => void;
  onClearStaged: () => void;
  onSubmitTurn: () => void;
}

export function ToolDock({
  stagedCount,
  pixelsPerTurn,
  isMyTurn,
  hasPartner,
  submitting,
  onUndoStaged,
  onClearStaged,
  onSubmitTurn,
}: TurnCommitControlsProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-xs text-[var(--ink-secondary)]">
        {stagedCount} / {pixelsPerTurn}
      </span>

      {stagedCount > 0 && (
        <>
          <button
            type="button"
            onClick={onUndoStaged}
            className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            title="Undo staged pixel (Ctrl+Z)"
            aria-label="Undo staged pixel"
          >
            <Undo2 className="h-4 w-4" />
          </button>

          {stagedCount > 1 && (
            <button
              type="button"
              onClick={onClearStaged}
              className="calm-transition rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--alert-error-ink)]"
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
        title={isMyTurn && stagedCount > 0 ? "Finish turn (Enter)" : undefined}
        className="calm-transition flex items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
      >
        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        {isMyTurn
          ? `Place ${stagedCount || ""} Pixel${stagedCount === 1 ? "" : "s"}`
          : hasPartner
            ? "Waiting for turn"
            : "Waiting for partner"}
      </button>
    </div>
  );
}
