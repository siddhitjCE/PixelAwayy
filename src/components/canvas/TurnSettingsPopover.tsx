"use client";

import { useEffect, useRef } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";

interface TurnSettingsPopoverProps {
  pixelsPerTurn: number;
  turnLimitDraft: number;
  onChangeTurnLimitDraft: (val: number) => void;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  saving: boolean;
  onSave: () => void;
}

export function TurnSettingsPopover({
  pixelsPerTurn,
  turnLimitDraft,
  onChangeTurnLimitDraft,
  open,
  onToggle,
  onClose,
  saving,
  onSave,
}: TurnSettingsPopoverProps) {
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const rafId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    function onPointerDown(e: PointerEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  return (
    <div className="relative" ref={popoverRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--ink-secondary)]" />
        <span className="font-mono">{pixelsPerTurn}</span> px/turn
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Pixels per turn"
          className="animate-gentle-in absolute right-0 mt-2 w-64 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-4 shadow-[var(--shadow-float)]"
        >
          <p className="text-xs font-semibold text-[var(--ink-primary)]">
            Pixels per turn
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
            Change how many pixels can be edited in a single turn.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <input
              ref={inputRef}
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
              disabled={saving}
              onClick={onSave}
              className="calm-transition flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
