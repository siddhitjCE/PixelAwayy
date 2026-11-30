"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Copy, Check, LogOut, ArrowRight, Loader2 } from "lucide-react";
import type { ArtworkSummaryDTO, ProfileDTO } from "@/types/pixelaway";
import { ArtworkThumbnail } from "@/components/gallery/ArtworkThumbnail";
import { CreateArtworkModal } from "@/components/gallery/CreateArtworkModal";

interface ArtsHubClientProps {
  currentUser: ProfileDTO;
  initialArtworks: ArtworkSummaryDTO[];
}

export function ArtsHubClient({
  currentUser,
  initialArtworks,
}: ArtsHubClientProps) {
  const router = useRouter();
  const [artworks] = useState<ArtworkSummaryDTO[]>(initialArtworks);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleJoinByCode(e: FormEvent) {
    e.preventDefault();
    const raw = inviteInput.trim();
    if (!raw) return;

    // Allow pasting either a full invite URL or the bare code
    const code = raw.includes("/invite/")
      ? raw.split("/invite/").pop()?.split(/[?#]/)[0] ?? raw
      : raw;

    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetch("/api/artworks/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteCode: code }),
      });
      const json = await res.json();
      if (!res.ok) {
        setJoinError(json.error ?? "Could not join artwork");
        return;
      }
      router.push(`/arts/${json.artworkId}`);
    } catch {
      setJoinError("Network error while joining invite");
    } finally {
      setJoining(false);
    }
  }

  async function copyInviteLink(artworkId: string, inviteCode: string) {
    const url = `${window.location.origin}/invite/${inviteCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(artworkId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 py-8 sm:px-10">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-[#E6DFD5] pb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 grid-cols-2 gap-0.5 rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-[#E6DFD5]">
            <span className="rounded-[2px] bg-[#D97757]" />
            <span className="rounded-[2px] bg-[#E9C46A]" />
            <span className="rounded-[2px] bg-[#6B8F71]" />
            <span className="rounded-[2px] bg-[#5E81AC]" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#2B2824]">
              Pixel Away
            </h1>
            <p className="text-xs text-[#6E675F]">
              Signed in as{" "}
              <span className="font-medium text-[#2B2824]">
                {currentUser.display_name}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-xl bg-[#2B2824] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#3F3B36]"
          >
            <Plus className="h-4 w-4" />
            New Canvas
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3.5 py-2.5 text-sm text-[#6E675F] transition-colors hover:border-[#C8BFB2] hover:text-[#2B2824]"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </header>

      <section className="mb-8 flex flex-col justify-between gap-4 rounded-3xl border border-[#E6DFD5] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-[#2B2824]">
            Join a partner&apos;s canvas
          </h2>
          <p className="text-xs text-[#6E675F]">
            Paste an invite link or code someone shared with you.
          </p>
        </div>

        <form
          onSubmit={handleJoinByCode}
          className="flex w-full max-w-md items-center gap-2"
        >
          <input
            type="text"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
            placeholder="Invite code or link"
            className="flex-1 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3.5 py-2 text-sm text-[#2B2824] placeholder:text-[#A49B90] focus:border-[#D97757] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={joining || !inviteInput.trim()}
            className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-4 py-2 text-sm font-medium text-[#2B2824] transition-colors hover:border-[#2B2824] disabled:opacity-50"
          >
            {joining ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Join
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </section>

      {joinError && (
        <div className="mb-6 rounded-2xl border border-[#C95D63]/30 bg-[#FDF3F3] px-4 py-3 text-sm text-[#9E3A40]">
          {joinError}
        </div>
      )}

      {artworks.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D8CFC2] bg-white/70 px-6 py-16 text-center">
          <p className="text-base font-medium text-[#2B2824]">
            No shared canvases yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6E675F]">
            Create a fresh pixel sheet and send the invite link to someone you
            want to paint with, or paste an invite code above.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#2B2824] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3F3B36]"
          >
            <Plus className="h-4 w-4" />
            Create First Canvas
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {artworks.map((art) => {
            const width = art.max_x - art.min_x + 1;
            const height = art.max_y - art.min_y + 1;
            const partner =
              art.creator_id === currentUser.id ? art.partner : art.creator;
            const isMyTurn = art.current_turn_user_id === currentUser.id;
            const waitingForPartnerJoin = !art.partner_id;

            let turnBadge = "Waiting for partner";
            let badgeStyle =
              "bg-[#F4EFE7] text-[#6E675F] border-[#E6DFD5]";
            if (isMyTurn) {
              turnBadge = "Your turn";
              badgeStyle =
                "bg-[#EFF5F0] text-[#3B5E44] border-[#C5DBC9]";
            } else if (art.partner_id && art.current_turn_user_id) {
              turnBadge = `${partner?.display_name ?? "Partner"}'s turn`;
              badgeStyle =
                "bg-[#FAF3EB] text-[#8F5538] border-[#EBD6C3]";
            }

            return (
              <div
                key={art.id}
                className="group flex flex-col justify-between rounded-3xl border border-[#E6DFD5] bg-white p-4 transition-shadow hover:shadow-md"
              >
                <Link href={`/arts/${art.id}`} className="block">
                  <div className="mb-4 aspect-square w-full overflow-hidden rounded-2xl bg-[#FAF7F2] p-2">
                    <ArtworkThumbnail
                      bgColor={art.bg_color}
                      minX={art.min_x}
                      maxX={art.max_x}
                      minY={art.min_y}
                      maxY={art.max_y}
                      pixels={art.preview_pixels}
                    />
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-[#2B2824] group-hover:text-[#D97757]">
                        {art.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6E675F]">
                        {partner
                          ? `With ${partner.display_name}`
                          : "Invite open for partner"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${badgeStyle}`}
                    >
                      {turnBadge}
                    </span>
                  </div>
                </Link>

                <div className="mt-4 flex items-center justify-between border-t border-[#F2ECE3] pt-3 text-xs text-[#8C847A]">
                  <span className="font-mono">
                    {width}×{height} · {art.pixels_per_turn} px/turn
                  </span>

                  {waitingForPartnerJoin && art.invite_code ? (
                    <button
                      type="button"
                      onClick={() => copyInviteLink(art.id, art.invite_code!)}
                      className="flex items-center gap-1 rounded-lg bg-[#FAF7F2] px-2.5 py-1 font-medium text-[#2B2824] hover:bg-[#EFE8DD]"
                    >
                      {copiedId === art.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#5B7B65]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy invite
                        </>
                      )}
                    </button>
                  ) : (
                    <span>{art.pixel_count} pixels</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateArtworkModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(artworkId) => {
          setShowCreateModal(false);
          router.push(`/arts/${artworkId}`);
        }}
      />
    </div>
  );
}
