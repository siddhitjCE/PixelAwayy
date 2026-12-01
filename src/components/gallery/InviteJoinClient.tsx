"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft } from "lucide-react";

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
      <div className="paper-surface animate-gentle-in w-full max-w-md rounded-3xl p-8">
        <Link
          href="/arts"
          className="calm-transition mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#6E675F] hover:text-[#2B2824]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to canvases
        </Link>

        {!preview || !preview.is_available ? (
          <div className="space-y-3">
            <h1 className="text-xl font-semibold text-[#2B2824]">
              Invite unavailable
            </h1>
            <p className="text-sm leading-relaxed text-[#6E675F]">
              This invite code may have expired or already been claimed by a
              partner.
            </p>
          </div>
        ) : preview.is_self ? (
          <div className="space-y-4">
            <h1 className="text-xl font-semibold text-[#2B2824]">
              {preview.title}
            </h1>
            <p className="text-sm leading-relaxed text-[#6E675F]">
              You created this canvas. Share this page&apos;s URL with your
              partner so they can join.
            </p>
            <Link
              href={`/arts/${preview.id}`}
              className="calm-transition inline-flex w-full items-center justify-center rounded-xl bg-[#2B2824] px-4 py-3 text-sm font-medium text-white hover:bg-[#3F3B36] active:scale-[0.99]"
            >
              Open Canvas
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#8C847A]">
                Shared Canvas Invite
              </p>
              <h1 className="mt-1.5 text-2xl font-semibold text-[#2B2824]">
                {preview.title}
              </h1>
              <p className="mt-1 text-sm text-[#6E675F]">
                Started by{" "}
                <span className="font-medium text-[#2B2824]">
                  {preview.creator_name}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E6DFD5] bg-[#FAF7F2]/80 p-3.5 text-xs">
              <div>
                <span className="block text-[#8C847A]">Pixels Placed</span>
                <span className="font-mono font-medium text-[#2B2824]">
                  {preview.pixel_count}
                </span>
              </div>
              <div>
                <span className="block text-[#8C847A]">Turn Pace</span>
                <span className="font-mono font-medium text-[#2B2824]">
                  {preview.pixels_per_turn} px / turn
                </span>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-[#C95D63]/30 bg-[#FDF3F3] px-4 py-2.5 text-sm text-[#9E3A40]">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleJoin}
              disabled={loading}
              className="calm-transition flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B2824] px-4 py-3 text-sm font-medium text-white hover:bg-[#3F3B36] active:scale-[0.99] disabled:opacity-60"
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
