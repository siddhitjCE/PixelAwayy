import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { updateArtworkPixelsPerTurn } from "@/server/services/artworkService";
import { updateTurnSettingsSchema } from "@/server/validators/artwork";
import { handleApiError } from "@/server/http";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { pixelsPerTurn } = updateTurnSettingsSchema.parse(body);
    const supabase = await createSupabaseServerClient();
    const artwork = await updateArtworkPixelsPerTurn(
      supabase,
      id,
      pixelsPerTurn
    );
    return NextResponse.json({ artwork });
  } catch (err) {
    return handleApiError(err);
  }
}
