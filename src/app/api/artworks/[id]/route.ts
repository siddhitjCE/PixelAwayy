import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { getArtworkDetail } from "@/server/services/artworkService";
import { handleApiError } from "@/server/http";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();
    const artwork = await getArtworkDetail(supabase, id);
    return NextResponse.json({ artwork });
  } catch (err) {
    return handleApiError(err);
  }
}
