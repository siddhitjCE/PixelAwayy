import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { expandArtworkBounds } from "@/server/services/artworkService";
import { expandBoundsSchema } from "@/server/validators/artwork";
import { handleApiError } from "@/server/http";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { direction, amount } = expandBoundsSchema.parse(body);
    const supabase = await createSupabaseServerClient();
    const artwork = await expandArtworkBounds(supabase, id, direction, amount);
    return NextResponse.json({ artwork });
  } catch (err) {
    return handleApiError(err);
  }
}
