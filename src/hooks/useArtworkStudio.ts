"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type {
  ArtworkDetailDTO,
  CommitTurnResult,
  PixelDTO,
  PixelHistoryDTO,
  StagedPixel,
} from "@/types/pixelaway";

export type RealtimeStatus = "connecting" | "live" | "reconnecting";

export function pixelKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function useArtworkStudio(
  initialArtwork: ArtworkDetailDTO,
  currentUserId: string
) {
  const [artwork, setArtwork] = useState<ArtworkDetailDTO>(initialArtwork);
  const [pixels, setPixels] = useState<PixelDTO[]>(initialArtwork.pixels);
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("connecting");

  const artworkRef = useRef(artwork);
  artworkRef.current = artwork;
  const pixelsRef = useRef(pixels);
  pixelsRef.current = pixels;

  const pixelMap = useMemo(() => {
    const map = new Map<string, PixelDTO>();
    for (const p of pixels) {
      map.set(pixelKey(p.x, p.y), p);
    }
    return map;
  }, [pixels]);

  const refreshArtwork = useCallback(async () => {
    try {
      const res = await fetch(`/api/artworks/${initialArtwork.id}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const json = await res.json();
      if (json.artwork) {
        setArtwork(json.artwork);
        setPixels(json.artwork.pixels);
      }
    } catch {
      // Ignore transient refresh errors
    }
  }, [initialArtwork.id]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    const artworkId = initialArtwork.id;
    setRealtimeStatus("connecting");

    const dbChannel = supabase
      .channel(`artwork-db-${artworkId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "artworks",
          filter: `id=eq.${artworkId}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const updated = payload.new;
          setArtwork((prev) => ({
            ...prev,
            min_x: Number(updated.min_x ?? prev.min_x),
            max_x: Number(updated.max_x ?? prev.max_x),
            min_y: Number(updated.min_y ?? prev.min_y),
            max_y: Number(updated.max_y ?? prev.max_y),
            pixels_per_turn: Number(
              updated.pixels_per_turn ?? prev.pixels_per_turn
            ),
            turn_number: Number(updated.turn_number ?? prev.turn_number),
            pixel_count: Number(updated.pixel_count ?? prev.pixel_count),
            partner_id:
              (updated.partner_id as string | null) ?? prev.partner_id,
            current_turn_user_id:
              (updated.current_turn_user_id as string | null) ?? null,
            invite_code: (updated.invite_code as string | null) ?? null,
            updated_at: String(updated.updated_at ?? prev.updated_at),
          }));
          // Refresh full details (partner profile & history) in background
          void refreshArtwork();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pixels",
          filter: `artwork_id=eq.${artworkId}`,
        },
        (payload: { eventType: string; new: Record<string, unknown> }) => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            const row = payload.new;
            const nextPixel: PixelDTO = {
              x: Number(row.x),
              y: Number(row.y),
              color: String(row.color),
              placed_by: (row.placed_by as string | null) ?? null,
              updated_at: row.updated_at ? String(row.updated_at) : undefined,
            };
            setPixels((prev) => {
              const idx = prev.findIndex(
                (p) => p.x === nextPixel.x && p.y === nextPixel.y
              );
              if (idx === -1) return [...prev, nextPixel];
              const copy = [...prev];
              copy[idx] = nextPixel;
              return copy;
            });
          }
        }
      )
      .subscribe((status: string) => {
        if (status === "SUBSCRIBED") {
          setRealtimeStatus("live");
        } else if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          setRealtimeStatus("reconnecting");
        }
      });

    const presenceChannel = supabase.channel(`artwork-presence-${artworkId}`, {
      config: { presence: { key: currentUserId } },
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState();
        const otherKeys = Object.keys(state).filter(
          (key) => key !== currentUserId
        );
        setPartnerOnline(otherKeys.length > 0);
      })
      .subscribe(async (status: string) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({
            user_id: currentUserId,
            online_at: new Date().toISOString(),
          });
        }
      });

    return () => {
      void supabase.removeChannel(dbChannel);
      void supabase.removeChannel(presenceChannel);
    };
  }, [initialArtwork.id, currentUserId, refreshArtwork]);

  async function commitTurn(
    staged: StagedPixel[],
    confirmOverwrite: boolean
  ): Promise<CommitTurnResult> {
    const prevArtwork = artworkRef.current;
    const prevPixels = pixelsRef.current;

    // Predict whether any staged coordinate overwrites an existing cell
    const hasLocalConflict = staged.some((sp) =>
      pixelMap.has(pixelKey(sp.x, sp.y))
    );
    const applyOptimistically = confirmOverwrite || !hasLocalConflict;

    if (applyOptimistically) {
      const nowIso = new Date().toISOString();
      const nextTurnNumber = prevArtwork.turn_number + 1;
      const nextTurnUserId = !prevArtwork.partner_id
        ? null
        : currentUserId === prevArtwork.creator_id
          ? prevArtwork.partner_id
          : prevArtwork.creator_id;

      const updatedMap = new Map<string, PixelDTO>();
      for (const p of prevPixels) {
        updatedMap.set(pixelKey(p.x, p.y), p);
      }

      const optimisticHistory: PixelHistoryDTO[] = [];
      staged.forEach((sp, idx) => {
        const key = pixelKey(sp.x, sp.y);
        const existing = updatedMap.get(key);
        updatedMap.set(key, {
          x: sp.x,
          y: sp.y,
          color: sp.color,
          placed_by: currentUserId,
          updated_at: nowIso,
        });
        optimisticHistory.push({
          id: -1 - idx - Date.now(),
          turn_number: nextTurnNumber,
          x: sp.x,
          y: sp.y,
          color: sp.color,
          previous_color: existing?.color ?? null,
          placed_by: currentUserId,
          created_at: nowIso,
        });
      });

      setPixels(Array.from(updatedMap.values()));
      setArtwork((prev) => ({
        ...prev,
        turn_number: nextTurnNumber,
        current_turn_user_id: nextTurnUserId,
        pixel_count: updatedMap.size,
        updated_at: nowIso,
        history: [...prev.history, ...optimisticHistory],
      }));
    }

    try {
      const res = await fetch(`/api/artworks/${prevArtwork.id}/turns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pixels: staged, confirmOverwrite }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (applyOptimistically) {
          setPixels(prevPixels);
          setArtwork(prevArtwork);
        }
        throw new Error(json.error ?? "Failed to place pixels");
      }

      if (json.status === "needs_confirmation") {
        if (applyOptimistically) {
          setPixels(prevPixels);
          setArtwork(prevArtwork);
        }
        return json as CommitTurnResult;
      }

      if (json.status === "committed") {
        setArtwork((prev) => ({
          ...prev,
          turn_number: Number(json.turn_number ?? prev.turn_number),
          current_turn_user_id:
            (json.current_turn_user_id as string | null) ?? null,
          pixel_count: Number(json.pixel_count ?? prev.pixel_count),
        }));
        void refreshArtwork();
      }

      return json as CommitTurnResult;
    } catch (err) {
      if (applyOptimistically) {
        setPixels(prevPixels);
        setArtwork(prevArtwork);
      }
      throw err;
    }
  }

  async function updatePixelsPerTurn(pixelsPerTurn: number) {
    const res = await fetch(`/api/artworks/${artwork.id}/settings`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pixelsPerTurn }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error ?? "Failed to update pixels per turn");
    }
    await refreshArtwork();
  }

  return {
    artwork,
    pixels,
    pixelMap,
    partnerOnline,
    realtimeStatus,
    refreshArtwork,
    commitTurn,
    updatePixelsPerTurn,
  };
}
