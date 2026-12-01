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
      <div className="paper-surface animate-gentle-in w-full max-w-md rounded-3xl p-8">
        <h1 className="text-lg font-semibold text-[#2B2824]">
          Something went wrong loading your studio
        </h1>
        <p className="mt-2 rounded-2xl border border-[#C95D63]/30 bg-[#FDF3F3] px-4 py-3 font-mono text-xs text-[#9E3A40]">
          {error.message || "Unexpected server error"}
        </p>
        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="calm-transition rounded-xl bg-[#2B2824] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F3B36]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="calm-transition rounded-xl border border-[#E6DFD5] px-4 py-2 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
          >
            Back home
          </Link>
        </div>
      </div>
    </main>
  );
}
