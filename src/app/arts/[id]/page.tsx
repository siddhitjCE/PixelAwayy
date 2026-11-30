import { notFound, redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  getArtworkDetail,
  ServiceError,
} from "@/server/services/artworkService";
import { PixelCanvasStudio } from "@/components/canvas/PixelCanvasStudio";

export const dynamic = "force-dynamic";

export default async function ArtworkCanvasPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!hasSupabaseEnv()) {
    redirect("/");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/?next=${encodeURIComponent(`/arts/${id}`)}`);
  }

  let artwork;
  try {
    artwork = await getArtworkDetail(supabase, id);
  } catch (err) {
    if (err instanceof ServiceError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_color")
    .eq("id", user.id)
    .maybeSingle();

  const currentUser = profile ?? {
    id: user.id,
    display_name:
      (user.user_metadata?.display_name as string | undefined) ??
      user.email?.split("@")[0] ??
      "Artist",
    avatar_color: "#D97757",
  };

  return (
    <PixelCanvasStudio initialArtwork={artwork} currentUser={currentUser} />
  );
}
