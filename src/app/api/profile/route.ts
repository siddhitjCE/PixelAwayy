import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  requireAuthenticatedUser,
  ServiceError,
} from "@/server/services/artworkService";
import { handleApiError } from "@/server/http";

const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Please enter a display name")
    .max(40, "Display name must be 40 characters or fewer"),
  avatarColor: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Avatar color must be a 6-digit hex code")
    .transform((val) => val.toUpperCase()),
});

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { displayName, avatarColor } = updateProfileSchema.parse(body);

    const supabase = await createSupabaseServerClient();
    const user = await requireAuthenticatedUser(supabase);

    const { data, error } = await supabase
      .from("profiles")
      .update({
        display_name: displayName,
        avatar_color: avatarColor,
      })
      .eq("id", user.id)
      .select("id, display_name, avatar_color")
      .single();

    if (error) {
      throw new ServiceError(error.message, 400);
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    return handleApiError(err);
  }
}
