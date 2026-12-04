import { redirect } from "next/navigation";
import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { listArtworksForUser } from "@/server/services/artworkService";
import { ArtsHubClient } from "@/components/gallery/ArtsHubClient";
import type { ArtworkSummaryDTO } from "@/types/pixelaway";

export const dynamic = "force-dynamic";

export default async function ArtsPage() {
  if (!hasSupabaseEnv()) {
    redirect("/");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  let profileData = null;
  let artworks: ArtworkSummaryDTO[] = [];
  let loadError: string | null = null;

  try {
    const [{ data: profile }, loadedArtworks] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, display_name, avatar_color")
        .eq("id", user.id)
        .maybeSingle(),
      listArtworksForUser(supabase),
    ]);
    profileData = profile;
    artworks = loadedArtworks;
  } catch (err) {
    console.error("Error loading /arts:", err);
    loadError =
      err instanceof Error ? err.message : "Failed to load your canvases.";
  }

  if (loadError) {
    return (
      <main className="bg-calm-wash flex min-h-screen items-center justify-center px-6 py-12">
        <div className="paper-surface animate-gentle-in relative z-10 w-full max-w-lg rounded-3xl p-8">
          <h1 className="text-lg font-semibold text-[var(--ink-primary)]">
            Could not load your studio
          </h1>
          <p className="mt-2 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-3 font-mono text-xs text-[var(--alert-error-ink)]">
            {loadError}
          </p>
          <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            If this is a fresh Supabase project, verify that{" "}
            <code className="font-mono">supabase/migrations/0001_init.sql</code>{" "}
            was executed in the Supabase SQL Editor and your{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> /{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            match the same project.
          </p>
          <div className="mt-5 flex items-center gap-3">
            <Link
              href="/arts"
              className="calm-transition rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
            >
              Retry
            </Link>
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

  const currentUser = profileData ?? {
    id: user.id,
    display_name:
      (user.user_metadata?.display_name as string | undefined) ??
      user.email?.split("@")[0] ??
      "Artist",
    avatar_color: "#D97757",
  };

  return (
    <ArtsHubClient currentUser={currentUser} initialArtworks={artworks} />
  );
}
