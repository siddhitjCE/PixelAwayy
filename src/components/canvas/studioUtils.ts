import { pixelKey } from "@/hooks/useArtworkStudio";
import type {
  PixelDTO,
  PixelHistoryDTO,
  ProfileDTO,
} from "@/types/pixelaway";

export type ToolMode = "draw" | "pan" | "eyedropper";

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

export interface CanvasRipple {
  x: number;
  y: number;
  color: string;
  createdAt: number;
}

export interface RecentTurnInfo {
  turnNumber: number;
  keys: Set<string>;
  points: Array<{ x: number; y: number }>;
  count: number;
  createdAt: string;
}

export interface TurnAuthorInfo {
  name: string;
  color: string;
}

export function isDarkHex(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function computeBounds(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return null;

  let minX = points[0].x;
  let maxX = points[0].x;
  let minY = points[0].y;
  let maxY = points[0].y;

  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  return { minX, maxX, minY, maxY };
}

export function computeFitCamera(
  viewport: { width: number; height: number },
  points: Array<{ x: number; y: number }>
): CameraState {
  const { width, height } = viewport;
  const bounds = computeBounds(points);

  if (!bounds) {
    const zoom = 20;
    return {
      zoom,
      x: width / 2 - 0.5 * zoom,
      y: height / 2 - 0.5 * zoom,
    };
  }

  const padCells = 6;
  const spanW = bounds.maxX - bounds.minX + 1 + padCells * 2;
  const spanH = bounds.maxY - bounds.minY + 1 + padCells * 2;

  const zoom = Math.max(
    1,
    Math.min(28, Math.floor(Math.min(width / spanW, height / spanH) * 10) / 10)
  );

  const centerX = (bounds.minX + bounds.maxX + 1) / 2;
  const centerY = (bounds.minY + bounds.maxY + 1) / 2;

  return {
    zoom,
    x: width / 2 - centerX * zoom,
    y: height / 2 - centerY * zoom,
  };
}

export function getLatestPartnerTurn(
  history: PixelHistoryDTO[],
  partnerId: string | null
): RecentTurnInfo | null {
  if (!partnerId || history.length === 0) return null;

  let latestTurn = -1;
  let latestCreatedAt = "";

  for (const entry of history) {
    if (entry.placed_by === partnerId && entry.turn_number > latestTurn) {
      latestTurn = entry.turn_number;
      latestCreatedAt = entry.created_at;
    }
  }

  if (latestTurn < 0) return null;

  const keys = new Set<string>();
  const points: Array<{ x: number; y: number }> = [];
  for (const entry of history) {
    if (entry.turn_number === latestTurn) {
      keys.add(pixelKey(entry.x, entry.y));
      points.push({ x: entry.x, y: entry.y });
    }
  }

  return {
    turnNumber: latestTurn,
    keys,
    points,
    count: keys.size,
    createdAt: latestCreatedAt,
  };
}

export function getTurnAuthor(
  history: PixelHistoryDTO[],
  turnNumber: number,
  currentUser: ProfileDTO,
  partner: ProfileDTO | null
): TurnAuthorInfo | null {
  if (turnNumber <= 0) return null;
  const match = history.find((entry) => entry.turn_number === turnNumber);
  if (!match?.placed_by) return null;
  if (match.placed_by === currentUser.id) {
    return { name: "You", color: currentUser.avatar_color };
  }
  if (partner && match.placed_by === partner.id) {
    return { name: partner.display_name, color: partner.avatar_color };
  }
  return null;
}

export function exportArtworkPng(
  title: string,
  bgColor: string,
  pixels: PixelDTO[]
): void {
  const bounds = computeBounds(pixels);
  const pad = 2;
  const minX = bounds ? bounds.minX - pad : 0;
  const minY = bounds ? bounds.minY - pad : 0;
  const exportW = bounds ? bounds.maxX - bounds.minX + 1 + pad * 2 : 64;
  const exportH = bounds ? bounds.maxY - bounds.minY + 1 + pad * 2 : 64;

  const scale = Math.max(
    1,
    Math.min(16, Math.floor(1024 / Math.max(exportW, exportH)))
  );

  const out = document.createElement("canvas");
  out.width = exportW * scale;
  out.height = exportH * scale;
  const ctx = out.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, out.width, out.height);

  for (const px of pixels) {
    ctx.fillStyle = px.color;
    ctx.fillRect(
      (px.x - minX) * scale,
      (px.y - minY) * scale,
      scale,
      scale
    );
  }

  const link = document.createElement("a");
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  link.download = `${slug || "pixel-away"}.png`;
  link.href = out.toDataURL("image/png");
  link.click();
}
