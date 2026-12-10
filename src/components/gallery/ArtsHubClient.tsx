"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Copy,
  Check,
  LogOut,
  ArrowRight,
  Loader2,
  Pencil,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import { copyToClipboard, formatRelativeTime } from "@/lib/format";
import type { ArtworkSummaryDTO, ProfileDTO } from "@/types/pixelaway";
import { ArtworkThumbnail } from "@/components/gallery/ArtworkThumbnail";
import { CreateArtworkModal } from "@/components/gallery/CreateArtworkModal";
import { ProfileSettingsModal } from "@/components/gallery/ProfileSettingsModal";
import { useCanvasTransition } from "@/components/ui/CanvasTransitionProvider";
import { ThemeSwitcher } from "@/components/ui/ThemeSwitcher";

interface ArtsHubClientProps {
  currentUser: ProfileDTO;
  initialArtworks: ArtworkSummaryDTO[];
}

type HubFilter = "all" | "my_turn" | "waiting";

export function ArtsHubClient({
  currentUser,
  initialArtworks,
}: ArtsHubClientProps) {
  const router = useRouter();
  const { startCanvasTransition } = useCanvasTransition();
  const [profile, setProfile] = useState<ProfileDTO>(currentUser);
  const [artworks, setArtworks] =
    useState<ArtworkSummaryDTO[]>(initialArtworks);
  const [filter, setFilter] = useState<HubFilter>("all");
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showJoinBar, setShowJoinBar] = useState(false);
  const [inviteInput, setInviteInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const refreshArtworks = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch("/api/artworks", { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (Array.isArray(json.artworks)) {
        setArtworks(json.artworks);
      }
    } catch {
      // Ignore transient refresh failures
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  }, []);

  // Keep turn badges and previews up-to-date when returning or via Realtime
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const channel = supabase
      .channel(`hub-artworks-${currentUser.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "artworks",
        },
        () => {
          void refreshArtworks();
        }
      )
      .subscribe();

    function onFocus() {
      void refreshArtworks();
    }
    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
      void supabase.removeChannel(channel);
    };
  }, [currentUser.id, refreshArtworks]);

  const counts = useMemo(() => {
    let myTurn = 0;
    let waiting = 0;
    for (const art of artworks) {
      if (art.current_turn_user_id === currentUser.id) {
        myTurn++;
      } else {
        waiting++;
      }
    }
    return { all: artworks.length, myTurn, waiting };
  }, [artworks, currentUser.id]);

  const visibleArtworks = useMemo(() => {
    if (filter === "my_turn") {
      return artworks.filter((a) => a.current_turn_user_id === currentUser.id);
    }
    if (filter === "waiting") {
      return artworks.filter((a) => a.current_turn_user_id !== currentUser.id);
    }
    return artworks;
  }, [artworks, filter, currentUser.id]);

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
      startCanvasTransition({ artworkId: json.artworkId });
    } catch {
      setJoinError("Network error while joining invite");
    } finally {
      setJoining(false);
    }
  }

  async function copyInviteLink(artworkId: string, inviteCode: string) {
    const url = `${window.location.origin}/invite/${inviteCode}`;
    const ok = await copyToClipboard(url);
    if (!ok) {
      setJoinError(
        "Could not copy invite link automatically. Please open the canvas to copy it."
      );
      return;
    }
    setCopiedId(artworkId);
    window.setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="bg-calm-wash min-h-screen">
      <div className="animate-gentle-in relative z-10 mx-auto max-w-6xl px-6 pb-8 pt-11 sm:px-10">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-soft)] pb-6">
          <div className="flex items-center gap-3.5">
            <div className="grid h-10 w-10 grid-cols-2 gap-0.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper)] p-1.5 shadow-[var(--shadow-xs)]">
              <span className="rounded-[2px] bg-[#D97757]" />
              <span className="rounded-[2px] bg-[#E9C46A]" />
              <span className="rounded-[2px] bg-[#6B8F71]" />
              <span className="rounded-[2px] bg-[#5E81AC]" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-[var(--ink-primary)]">
                Pixel Away
              </h1>
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="calm-transition group mt-0.5 flex items-center gap-1.5 rounded-full text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                title="Edit profile"
              >
                <span>Signed in as</span>
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full ring-1 ring-black/10"
                  style={{ backgroundColor: profile.avatar_color }}
                />
                <span className="font-medium text-[var(--ink-primary)]">
                  {profile.display_name}
                </span>
                <Pencil className="h-3 w-3 opacity-50 transition-opacity group-hover:opacity-100" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeSwitcher />

            {artworks.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setShowJoinBar((v) => !v);
                  setJoinError(null);
                }}
                aria-expanded={showJoinBar}
                className={`calm-transition flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium ${
                  showJoinBar
                    ? "border-[var(--ink-primary)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                    : "border-[var(--border-soft)] bg-[var(--bg-paper-glass)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Join
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="calm-transition flex items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2.5 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              New Canvas
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-3.5 py-2.5 text-sm text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </header>

        {/* Collapsible join bar for returning artists */}
        {artworks.length > 0 && showJoinBar && (
          <section className="paper-surface animate-gentle-in mb-7 flex flex-col justify-between gap-3 rounded-3xl p-4 sm:flex-row sm:items-center sm:px-5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Join a partner&apos;s canvas
              </h2>
              <p className="text-xs text-[var(--ink-secondary)]">
                Paste an invite link or code someone shared with you.
              </p>
            </div>

            <form
              onSubmit={handleJoinByCode}
              className="flex w-full max-w-md items-center gap-2"
            >
              <input
                type="text"
                autoFocus
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Invite code or link"
                className="calm-transition flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--accent-warm)] focus:bg-[var(--bg-paper)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus-ring)]"
              />
              <button
                type="submit"
                disabled={joining || !inviteInput.trim()}
                className="calm-transition flex items-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-50"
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
              <button
                type="button"
                onClick={() => setShowJoinBar(false)}
                className="rounded-xl p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
                aria-label="Close join bar"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </section>
        )}

        {joinError && (
          <div className="animate-gentle-in mb-6 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 text-sm text-[var(--alert-error-ink)]">
            {joinError}
          </div>
        )}

        {artworks.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] p-1">
              {(
                [
                  { id: "all", label: `All (${counts.all})` },
                  { id: "my_turn", label: `Your turn (${counts.myTurn})` },
                  { id: "waiting", label: `Waiting (${counts.waiting})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`calm-transition rounded-xl px-3 py-1.5 text-xs font-medium ${
                    filter === tab.id
                      ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)] shadow-[var(--shadow-xs)]"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => void refreshArtworks(true)}
              className="calm-transition inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              title="Refresh canvases"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              Refresh
            </button>
          </div>
        )}

        {artworks.length === 0 ? (
          <div className="paper-surface rounded-3xl border-dashed px-6 py-14 text-center">
            <p className="text-base font-medium text-[var(--ink-primary)]">
              No shared canvases yet
            </p>
            <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--ink-secondary)]">
              Create a fresh pixel sheet and send the invite link to someone you
              want to paint with, or paste an invite code below.
            </p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="calm-transition mt-6 inline-flex items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] px-5 py-2.5 text-sm font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)] active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Create First Canvas
            </button>

            <form
              onSubmit={handleJoinByCode}
              className="mx-auto mt-8 flex max-w-md items-center gap-2 border-t border-[var(--border-subtle)] pt-6"
            >
              <input
                type="text"
                value={inviteInput}
                onChange={(e) => setInviteInput(e.target.value)}
                placeholder="Paste a partner's invite code or link"
                className="calm-transition flex-1 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-input)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--accent-warm)] focus:bg-[var(--bg-paper)] focus:outline-none focus:ring-3 focus:ring-[var(--accent-focus-ring)]"
              />
              <button
                type="submit"
                disabled={joining || !inviteInput.trim()}
                className="calm-transition flex items-center gap-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)] disabled:opacity-50"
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
          </div>
        ) : visibleArtworks.length === 0 ? (
          <div className="paper-surface rounded-3xl px-6 py-12 text-center">
            <p className="text-sm text-[var(--ink-secondary)]">
              No canvases in this view right now.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleArtworks.map((art) => {
              const partner =
                art.creator_id === currentUser.id ? art.partner : art.creator;
              const isMyTurn = art.current_turn_user_id === currentUser.id;
              const waitingForPartnerJoin = !art.partner_id;
              const updatedLabel = formatRelativeTime(art.updated_at);

              let turnBadge = "Waiting for partner";
              let badgeStyle =
                "bg-[var(--badge-neutral-bg)] text-[var(--badge-neutral-ink)] border-[var(--badge-neutral-border)]";
              if (isMyTurn) {
                turnBadge = "Your turn";
                badgeStyle =
                  "bg-[var(--badge-turn-bg)] text-[var(--badge-turn-ink)] border-[var(--badge-turn-border)]";
              } else if (art.partner_id && art.current_turn_user_id) {
                turnBadge = `${partner?.display_name ?? "Partner"}'s turn`;
                badgeStyle =
                  "bg-[var(--badge-partner-bg)] text-[var(--badge-partner-ink)] border-[var(--badge-partner-border)]";
              }

              return (
                <div
                  key={art.id}
                  className="paper-surface calm-transition group flex flex-col justify-between rounded-3xl p-4 hover:-translate-y-0.5 hover:shadow-[var(--shadow-float)]"
                >
                  <Link
                    href={`/arts/${art.id}`}
                    className="block"
                    onMouseEnter={() => router.prefetch(`/arts/${art.id}`)}
                    onFocus={() => router.prefetch(`/arts/${art.id}`)}
                    onClick={(e) => {
                      if (
                        e.defaultPrevented ||
                        e.button !== 0 ||
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey
                      ) {
                        return;
                      }
                      e.preventDefault();
                      const thumbCanvas =
                        e.currentTarget.querySelector("canvas");
                      startCanvasTransition({
                        artworkId: art.id,
                        bgColor: art.bg_color,
                        previewPixels: art.preview_pixels,
                        sourceCanvas: thumbCanvas,
                      });
                    }}
                  >
                    <div className="mb-4 aspect-square w-full overflow-hidden rounded-2xl bg-[var(--bg-subtle)] p-2">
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
                        <h3 className="calm-transition truncate text-base font-semibold text-[var(--ink-primary)] group-hover:text-[var(--accent-warm)]">
                          {art.title}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--ink-secondary)]">
                          {partner ? (
                            <>
                              <span
                                className="inline-block h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: partner.avatar_color }}
                              />
                              <span className="truncate">
                                With {partner.display_name}
                              </span>
                            </>
                          ) : (
                            <span>Invite open for partner</span>
                          )}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${badgeStyle}`}
                      >
                        {isMyTurn && (
                          <span className="animate-breathe h-1.5 w-1.5 rounded-full bg-[var(--accent-sage)]" />
                        )}
                        {turnBadge}
                      </span>
                    </div>
                  </Link>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--ink-muted)]">
                    <span>
                      {art.turn_number > 0
                        ? `Turn ${art.turn_number}`
                        : "New canvas"}
                    </span>

                    {waitingForPartnerJoin && art.invite_code ? (
                      <button
                        type="button"
                        onClick={() => copyInviteLink(art.id, art.invite_code!)}
                        className="calm-transition flex items-center gap-1 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-hover)]"
                      >
                        {copiedId === art.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[var(--accent-sage)]" />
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
                      <span>{updatedLabel || `${art.pixel_count} px`}</span>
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
          onCreated={(artworkId, bgColor) => {
            setShowCreateModal(false);
            startCanvasTransition({ artworkId, bgColor });
          }}
        />

        <ProfileSettingsModal
          open={showProfileModal}
          profile={profile}
          onClose={() => setShowProfileModal(false)}
          onSaved={(updated) => {
            setProfile(updated);
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}
