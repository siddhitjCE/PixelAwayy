"use client";

import { useEffect, type ReactNode } from "react";

interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  disableClose?: boolean;
  maxWidthClassName?: string;
  children: ReactNode;
}

/** Accessible frosted-paper dialog wrapper with Escape and backdrop dismissal. */
export function ModalShell({
  open,
  onClose,
  disableClose = false,
  maxWidthClassName = "max-w-md",
  children,
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !disableClose) {
        onClose();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, disableClose, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--backdrop-modal)] p-4 backdrop-blur-[4px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !disableClose) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`animate-gentle-in w-full ${maxWidthClassName} rounded-3xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-6 text-[var(--ink-primary)] shadow-[var(--shadow-float)] sm:p-7`}
      >
        {children}
      </div>
    </div>
  );
}
