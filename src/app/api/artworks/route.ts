import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { createArtwork, listArtworksForUser } from "@/server/services/artworkService";
import { createArtworkSchema } from "@/server/validators/artwork";
import { handleApiError } from "@/server/http";

export async function GET() {
  try {
    const supabase = await createSupabaseServerClient();
    const artworks = await listArtworksForUser(supabase);
    return NextResponse.json({ artworks });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createArtworkSchema.parse(body);
    const supabase = await createSupabaseServerClient();
    const artwork = await createArtwork(supabase, parsed);
    return NextResponse.json({ artwork }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
