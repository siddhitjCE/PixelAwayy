import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { InviteJoinClient } from "@/components/gallery/InviteJoinClient";

export const dynamic = "force-dynamic";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  if (!hasSupabaseEnv()) {
    redirect("/");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/?next=${encodeURIComponent(`/invite/${code}`)}`);
  }

  const { data: preview } = await supabase.rpc("get_invite_preview", {
    p_invite_code: code,
  });

  return <InviteJoinClient inviteCode={code} preview={preview ?? null} />;
}
