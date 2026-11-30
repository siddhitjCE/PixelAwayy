import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { claimArtworkInvite } from "@/server/services/artworkService";
import { joinInviteSchema } from "@/server/validators/artwork";
import { handleApiError } from "@/server/http";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { inviteCode } = joinInviteSchema.parse(body);
    const supabase = await createSupabaseServerClient();
    const artworkId = await claimArtworkInvite(supabase, inviteCode);
    return NextResponse.json({ artworkId });
  } catch (err) {
    return handleApiError(err);
  }
}
