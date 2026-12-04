"use client";

import Link from "next/link";

export default function ArtsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="bg-calm-wash flex min-h-screen items-center justify-center px-6 py-12">
      <div className="paper-surface animate-gentle-in relative z-10 w-full max-w-md rounded-3xl p-8">
        <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
          Something went wrong loading your studio
        </h1>
        <p className="mt-2 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 font-mono text-xs text-[var(--alert-error-ink)]">
          {error.message || "Unexpected server error"}
        </p>
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="calm-transition rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="calm-transition rounded-xl border border-[var(--border-soft)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
