"use client";

import { Loader2, AlertCircle } from "lucide-react";
import type { OverwriteConflict } from "@/types/pixelaway";
import { ModalShell } from "@/components/ui/ModalShell";

interface OverwriteConfirmModalProps {
  conflicts: OverwriteConflict[];
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function OverwriteConfirmModal({
  conflicts,
  loading,
  onCancel,
  onConfirm,
}: OverwriteConfirmModalProps) {
  return (
    <ModalShell
      open={conflicts.length > 0}
      onClose={onCancel}
      disableClose={loading}
      maxWidthClassName="max-w-md"
    >
      <div className="mb-3 flex items-start gap-3">
        <div className="mt-0.5 rounded-xl bg-[#FAF3EB] p-2 text-[#B86A44]">
          <AlertCircle className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-[#2B2824]">
            Replace existing {conflicts.length === 1 ? "pixel" : "pixels"}?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#6E675F]">
            {conflicts.length === 1
              ? "This cell already has a color on the sheet. Confirm if you want to paint over it."
              : `${conflicts.length} of your staged cells already have colors on the sheet. Confirm if you want to paint over them.`}
          </p>
        </div>
      </div>

      <div className="my-4 max-h-40 space-y-2 overflow-y-auto rounded-2xl border border-[#E6DFD5] bg-[#FAF7F2]/85 p-3">
        {conflicts.map((conflict) => (
          <div
            key={`${conflict.x},${conflict.y}`}
            className="flex items-center justify-between text-xs"
          >
            <span className="font-mono text-[#6E675F]">
              ({conflict.x}, {conflict.y})
            </span>
            <div className="flex items-center gap-2">
              <span
                className="h-4 w-4 rounded border border-[#D4CCC0]"
                style={{ backgroundColor: conflict.existingColor }}
                title={conflict.existingColor}
              />
              <span className="text-[#8C847A]">→</span>
              <span
                className="h-4 w-4 rounded border border-[#D4CCC0]"
                style={{ backgroundColor: conflict.newColor }}
                title={conflict.newColor}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="calm-transition rounded-xl px-4 py-2 text-sm font-medium text-[#6E675F] hover:bg-[#F2ECE3]"
        >
          Go back
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="calm-transition flex items-center gap-2 rounded-xl bg-[#2B2824] px-4 py-2 text-sm font-medium text-white hover:bg-[#3F3B36] active:scale-[0.99] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Replace &amp; Finish Turn
        </button>
      </div>
    </ModalShell>
  );
}
