"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

interface InvitePreview {
  id: string;
  title: string;
  pixel_count: number;
  pixels_per_turn: number;
  creator_name: string;
  is_available: boolean;
  is_self: boolean;
}

export function InviteJoinClient({
  inviteCode,
  preview,
}: {
  inviteCode: string;
  preview: InvitePreview | null;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleJoin() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/artworks/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Unable to join this canvas");
        return;
      }
      router.push(`/arts/${json.artworkId}`);
    } catch {
      setError("Network error while joining canvas");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-calm-wash flex min-h-screen items-center justify-center px-6 py-12">
      <div className="paper-surface animate-gentle-in relative z-10 w-full max-w-md rounded-3xl p-8">
        <div className="mb-6 flex items-center justify-between gap-2">
          <Link
            href="/arts"
            className="calm-transition inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to canvases
          </Link>
          <ThemeSwitcher compact />
        </div>

        {!preview || !preview.is_available ? (
          <div className="space-y-3">
            <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
              Invite unavailable
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              This invite code may have expired or already been claimed by a
              partner.
            </p>
          </div>
        ) : preview.is_self ? (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold text-[var(--ink-primary)]">
              {preview.title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              You created this canvas. Share this page&apos;s URL with your
              partner so they can join.
            </p>
            <Link
              href={`/arts/${preview.id}`}
              className="calm-transition inline-flex w-full items-center justify-center rounded-xl bg-[var(--btn-primary-bg)] px-4 py-3 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99]"
            >
              Open Canvas
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Shared Canvas Invite
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold text-[var(--ink-primary)]">
                {preview.title}
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Started by{" "}
                <span className="font-medium text-[var(--ink-primary)]">
                  {preview.creator_name}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-input)] p-3.5 text-xs">
              <div>
                <span className="block text-[var(--ink-muted)]">
                  Pixels Placed
                </span>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {preview.pixel_count}
                </span>
              </div>
              <div>
                <span className="block text-[var(--ink-muted)]">Turn Pace</span>
                <span className="font-mono font-medium text-[var(--ink-primary)]">
                  {preview.pixels_per_turn} px / turn
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-2.5 text-sm text-[var(--alert-error-ink)]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleJoin}
              disabled={loading}
              className="calm-transition flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-3 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99] disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Join &amp; Open Canvas
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
