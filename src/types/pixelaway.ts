export interface ProfileDTO {
  id: string;
  display_name: string;
  avatar_color: string;
}

export interface PixelDTO {
  x: number;
  y: number;
  color: string;
  placed_by: string | null;
  updated_at?: string;
}

export interface PixelHistoryDTO {
  id: number;
  turn_number: number;
  x: number;
  y: number;
  color: string;
  previous_color: string | null;
  placed_by: string | null;
  created_at: string;
}

export interface ArtworkSummaryDTO {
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
  creator: ProfileDTO | null;
  partner: ProfileDTO | null;
  preview_pixels: Array<{ x: number; y: number; color: string }>;
}

export interface ArtworkDetailDTO extends ArtworkSummaryDTO {
  pixels: PixelDTO[];
  history: PixelHistoryDTO[];
}

export interface StagedPixel {
  x: number;
  y: number;
  color: string;
}

export interface OverwriteConflict {
  x: number;
  y: number;
  existingColor: string;
  newColor: string;
}

export type CommitTurnResult =
  | {
      status: "needs_confirmation";
      conflicts: OverwriteConflict[];
    }
  | {
      status: "committed";
      turn_number: number;
      current_turn_user_id: string | null;
      pixel_count: number;
    };

export type ExpandDirection = "top" | "bottom" | "left" | "right" | "all";
