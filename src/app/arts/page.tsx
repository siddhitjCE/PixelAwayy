import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { listArtworksForUser } from "@/server/services/artworkService";
import { ArtsHubClient } from "@/components/gallery/ArtsHubClient";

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

  const [{ data: profile }, artworks] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, avatar_color")
      .eq("id", user.id)
      .maybeSingle(),
    listArtworksForUser(supabase),
  ]);

  const currentUser = profile ?? {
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
