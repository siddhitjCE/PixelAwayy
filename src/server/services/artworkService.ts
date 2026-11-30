import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ArtworkDetailDTO,
  ArtworkSummaryDTO,
  CommitTurnResult,
  ExpandDirection,
  PixelDTO,
  PixelHistoryDTO,
  ProfileDTO,
  StagedPixel,
} from "@/types/pixelaway";

export class ServiceError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "ServiceError";
    this.status = status;
  }
}

interface RawArtworkRow {
  id: string;
  title: string;
  bg_color: string;
  min_x: number;
  max_x: number;
  min_y: number;
  max_y: number;
  pixels_per_turn: number;
  turn_number: number;
  pixel_count: number;
  creator_id: string;
  partner_id: string | null;
  current_turn_user_id: string | null;
  invite_code: string | null;
  updated_at: string;
  created_at: string;
}

async function fetchProfileMap(
  supabase: SupabaseClient,
  userIds: Array<string | null | undefined>
): Promise<Map<string, ProfileDTO>> {
  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => Boolean(id)))
  );
  const map = new Map<string, ProfileDTO>();
  if (uniqueIds.length === 0) return map;

  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, avatar_color")
    .in("id", uniqueIds);

  for (const row of (data ?? []) as ProfileDTO[]) {
    map.set(row.id, row);
  }
  return map;
}

export async function requireAuthenticatedUser(supabase: SupabaseClient) {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw new ServiceError("Please sign in to continue", 401);
  }

  return user;
}

async function fetchAllPixels(
  supabase: SupabaseClient,
  artworkId: string
): Promise<PixelDTO[]> {
  const pageSize = 5000;
  const all: PixelDTO[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("pixels")
      .select("x, y, color, placed_by, updated_at")
      .eq("artwork_id", artworkId)
      .order("y", { ascending: true })
      .order("x", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new ServiceError(error.message, 500);
    }

    const batch = (data ?? []) as PixelDTO[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return all;
}

async function fetchArtworkHistory(
  supabase: SupabaseClient,
  artworkId: string
): Promise<PixelHistoryDTO[]> {
  const pageSize = 5000;
  const all: PixelHistoryDTO[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from("pixel_history")
      .select("id, turn_number, x, y, color, previous_color, placed_by, created_at")
      .eq("artwork_id", artworkId)
      .order("turn_number", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new ServiceError(error.message, 500);
    }

    const batch = (data ?? []) as PixelHistoryDTO[];
    all.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }

  return all;
}

export async function listArtworksForUser(
  supabase: SupabaseClient
): Promise<ArtworkSummaryDTO[]> {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase
    .from("artworks")
    .select(
      `
      id, title, bg_color, min_x, max_x, min_y, max_y,
      pixels_per_turn, turn_number, pixel_count,
      creator_id, partner_id, current_turn_user_id, invite_code,
      updated_at, created_at
    `
    )
    .order("updated_at", { ascending: false });

  if (error) {
    throw new ServiceError(error.message, 500);
  }

  const rows = (data ?? []) as RawArtworkRow[];
  const profileMap = await fetchProfileMap(
    supabase,
    rows.flatMap((r) => [r.creator_id, r.partner_id])
  );

  const summaries = await Promise.all(
    rows.map(async (row) => {
      const { data: previewData } = await supabase
        .from("pixels")
        .select("x, y, color")
        .eq("artwork_id", row.id)
        .order("updated_at", { ascending: false })
        .limit(800);

      return {
        id: row.id,
        title: row.title,
        bg_color: row.bg_color,
        min_x: row.min_x,
        max_x: row.max_x,
        min_y: row.min_y,
        max_y: row.max_y,
        pixels_per_turn: row.pixels_per_turn,
        turn_number: row.turn_number,
        pixel_count: row.pixel_count,
        creator_id: row.creator_id,
        partner_id: row.partner_id,
        current_turn_user_id: row.current_turn_user_id,
        invite_code: row.invite_code,
        updated_at: row.updated_at,
        created_at: row.created_at,
        creator: profileMap.get(row.creator_id) ?? null,
        partner: row.partner_id ? (profileMap.get(row.partner_id) ?? null) : null,
        preview_pixels: (previewData ?? []) as Array<{
          x: number;
          y: number;
          color: string;
        }>,
      };
    })
  );

  return summaries;
}

export async function getArtworkDetail(
  supabase: SupabaseClient,
  artworkId: string
): Promise<ArtworkDetailDTO> {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase
    .from("artworks")
    .select(
      `
      id, title, bg_color, min_x, max_x, min_y, max_y,
      pixels_per_turn, turn_number, pixel_count,
      creator_id, partner_id, current_turn_user_id, invite_code,
      updated_at, created_at
    `
    )
    .eq("id", artworkId)
    .maybeSingle();

  if (error) {
    throw new ServiceError(error.message, 500);
  }

  if (!data) {
    throw new ServiceError("Artwork not found or access denied", 404);
  }

  const row = data as RawArtworkRow;
  const [profileMap, pixels, history] = await Promise.all([
    fetchProfileMap(supabase, [row.creator_id, row.partner_id]),
    fetchAllPixels(supabase, artworkId),
    fetchArtworkHistory(supabase, artworkId),
  ]);

  return {
    id: row.id,
    title: row.title,
    bg_color: row.bg_color,
    min_x: row.min_x,
    max_x: row.max_x,
    min_y: row.min_y,
    max_y: row.max_y,
    pixels_per_turn: row.pixels_per_turn,
    turn_number: row.turn_number,
    pixel_count: row.pixel_count,
    creator_id: row.creator_id,
    partner_id: row.partner_id,
    current_turn_user_id: row.current_turn_user_id,
    invite_code: row.invite_code,
    updated_at: row.updated_at,
    created_at: row.created_at,
    creator: profileMap.get(row.creator_id) ?? null,
    partner: row.partner_id ? (profileMap.get(row.partner_id) ?? null) : null,
    preview_pixels: [],
    pixels,
    history,
  };
}

export async function createArtwork(
  supabase: SupabaseClient,
  input: {
    title: string;
    width: number;
    height: number;
    pixelsPerTurn: number;
    bgColor: string;
  }
) {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc("create_artwork", {
    p_title: input.title,
    p_width: input.width,
    p_height: input.height,
    p_pixels_per_turn: input.pixelsPerTurn,
    p_bg_color: input.bgColor,
  });

  if (error) {
    throw new ServiceError(error.message, 400);
  }

  return data;
}

export async function claimArtworkInvite(
  supabase: SupabaseClient,
  inviteCode: string
): Promise<string> {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc("claim_artwork_invite", {
    p_invite_code: inviteCode,
  });

  if (error) {
    throw new ServiceError(error.message, 400);
  }

  return data as string;
}

export async function commitArtworkTurn(
  supabase: SupabaseClient,
  artworkId: string,
  pixels: StagedPixel[],
  confirmOverwrite: boolean
): Promise<CommitTurnResult> {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc("commit_turn", {
    p_artwork_id: artworkId,
    p_pixels: pixels,
    p_confirm_overwrite: confirmOverwrite,
  });

  if (error) {
    throw new ServiceError(error.message, 400);
  }

  return data as CommitTurnResult;
}

export async function expandArtworkBounds(
  supabase: SupabaseClient,
  artworkId: string,
  direction: ExpandDirection,
  amount: number
) {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc("expand_artwork_bounds", {
    p_artwork_id: artworkId,
    p_direction: direction,
    p_amount: amount,
  });

  if (error) {
    throw new ServiceError(error.message, 400);
  }

  return data;
}

export async function updateArtworkPixelsPerTurn(
  supabase: SupabaseClient,
  artworkId: string,
  pixelsPerTurn: number
) {
  await requireAuthenticatedUser(supabase);

  const { data, error } = await supabase.rpc("update_pixels_per_turn", {
    p_artwork_id: artworkId,
    p_pixels_per_turn: pixelsPerTurn,
  });

  if (error) {
    throw new ServiceError(error.message, 400);
  }

  return data;
}
