import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { commitArtworkTurn } from "@/server/services/artworkService";
import { commitTurnSchema } from "@/server/validators/artwork";
import { handleApiError } from "@/server/http";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { pixels, confirmOverwrite } = commitTurnSchema.parse(body);
    const supabase = await createSupabaseServerClient();
    const result = await commitArtworkTurn(
      supabase,
      id,
      pixels,
      confirmOverwrite
    );
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
