"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Expand,
  Grid3X3,
  Hand,
  Loader2,
  Maximize2,
  Pause,
  Pencil,
  Pipette,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { STUDIO_PALETTE } from "@/lib/palette";
import { pixelKey, useArtworkStudio } from "@/hooks/useArtworkStudio";
import { OverwriteConfirmModal } from "@/components/canvas/OverwriteConfirmModal";
import type {
  ArtworkDetailDTO,
  ExpandDirection,
  OverwriteConflict,
  ProfileDTO,
  StagedPixel,
} from "@/types/pixelaway";

interface PixelCanvasStudioProps {
  initialArtwork: ArtworkDetailDTO;
  currentUser: ProfileDTO;
}

type ToolMode = "draw" | "pan" | "eyedropper";

export function PixelCanvasStudio({
  initialArtwork,
  currentUser,
}: PixelCanvasStudioProps) {
  const {
    artwork,
    pixels,
    pixelMap,
    partnerOnline,
    commitTurn,
    expandBounds,
    updatePixelsPerTurn,
  } = useArtworkStudio(initialArtwork, currentUser.id);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 });
  const [camera, setCamera] = useState({ x: 0, y: 0, zoom: 12 });
  const hasFittedOnce = useRef(false);

  const [tool, setTool] = useState<ToolMode>("draw");
  const [spacePressed, setSpacePressed] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [selectedColor, setSelectedColor] = useState<string>(STUDIO_PALETTE[5]);
  const [stagedPixels, setStagedPixels] = useState<StagedPixel[]>([]);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const [conflicts, setConflicts] = useState<OverwriteConflict[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Popovers for mid-drawing adjustments
  const [showTurnSettings, setShowTurnSettings] = useState(false);
  const [turnLimitDraft, setTurnLimitDraft] = useState(artwork.pixels_per_turn);
  const [savingTurnLimit, setSavingTurnLimit] = useState(false);

  const [showExpandMenu, setShowExpandMenu] = useState(false);
  const [expandAmount, setExpandAmount] = useState(32);
  const [expanding, setExpanding] = useState(false);

  // Replay mode
  const [replayOpen, setReplayOpen] = useState(false);
  const [replayTurn, setReplayTurn] = useState(0);
  const [replayPlaying, setReplayPlaying] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    panning: boolean;
    startClientX: number;
    startClientY: number;
    startCamX: number;
    startCamY: number;
    moved: boolean;
  }>({
    active: false,
    panning: false,
    startClientX: 0,
    startClientY: 0,
    startCamX: 0,
    startCamY: 0,
    moved: false,
  });

  const sheetWidth = artwork.max_x - artwork.min_x + 1;
  const sheetHeight = artwork.max_y - artwork.min_y + 1;
  const isMyTurn = artwork.current_turn_user_id === currentUser.id;
  const partner =
    artwork.creator_id === currentUser.id ? artwork.partner : artwork.creator;

  const stagedMap = useMemo(() => {
    const map = new Map<string, StagedPixel>();
    for (const sp of stagedPixels) {
      map.set(pixelKey(sp.x, sp.y), sp);
    }
    return map;
  }, [stagedPixels]);

  // Keep draft synced when partner updates pixels_per_turn
  useEffect(() => {
    setTurnLimitDraft(artwork.pixels_per_turn);
    setStagedPixels((prev) => prev.slice(0, artwork.pixels_per_turn));
  }, [artwork.pixels_per_turn]);

  // Clear staged pixels if turn passes away
  useEffect(() => {
    if (!isMyTurn) {
      setStagedPixels([]);
    }
  }, [isMyTurn]);

  const fitToSheet = useCallback(() => {
    const { width, height } = viewportSize;
    if (width <= 0 || height <= 0) return;

    const padding = 88;
    const availW = Math.max(120, width - padding);
    const availH = Math.max(120, height - padding);
    const zoom = Math.max(
      1,
      Math.min(32, Math.floor(Math.min(availW / sheetWidth, availH / sheetHeight) * 10) / 10)
    );

    const centerX = (artwork.min_x + artwork.max_x + 1) / 2;
    const centerY = (artwork.min_y + artwork.max_y + 1) / 2;

    setCamera({
      zoom,
      x: width / 2 - centerX * zoom,
      y: height / 2 - centerY * zoom,
    });
  }, [viewportSize, sheetWidth, sheetHeight, artwork.min_x, artwork.max_x, artwork.min_y, artwork.max_y]);

  // Observe container size
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setViewportSize({
        width: Math.floor(rect.width),
        height: Math.floor(rect.height),
      });
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasFittedOnce.current && viewportSize.width > 100) {
      hasFittedOnce.current = true;
      fitToSheet();
    }
  }, [viewportSize.width, fitToSheet]);

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setSpacePressed(true);
      } else if (e.key === "g" || e.key === "G") {
        setShowGrid((g) => !g);
      } else if (e.key === "i" || e.key === "I") {
        setTool("eyedropper");
      } else if (e.key === "b" || e.key === "B") {
        setTool("draw");
      } else if (e.key === "h" || e.key === "H") {
        setTool("pan");
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        setStagedPixels((prev) => prev.slice(0, -1));
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") {
        setSpacePressed(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Replay animation loop
  useEffect(() => {
    if (!replayOpen || !replayPlaying) return;
    const timer = setInterval(() => {
      setReplayTurn((prev) => {
        if (prev >= artwork.turn_number) {
          setReplayPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 350);
    return () => clearInterval(timer);
  }, [replayOpen, replayPlaying, artwork.turn_number]);

  // Replay pixel map up to replayTurn
  const replayPixelMap = useMemo(() => {
    if (!replayOpen) return null;
    const map = new Map<string, string>();
    for (const entry of artwork.history) {
      if (entry.turn_number <= replayTurn) {
        map.set(pixelKey(entry.x, entry.y), entry.color);
      }
    }
    return map;
  }, [replayOpen, replayTurn, artwork.history]);

  // Draw canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(viewportSize.width * dpr));
    canvas.height = Math.max(1, Math.floor(viewportSize.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Outer desk background
    ctx.fillStyle = "#EAE3D8";
    ctx.fillRect(0, 0, viewportSize.width, viewportSize.height);

    const sheetLeft = camera.x + artwork.min_x * camera.zoom;
    const sheetTop = camera.y + artwork.min_y * camera.zoom;
    const sheetPxW = sheetWidth * camera.zoom;
    const sheetPxH = sheetHeight * camera.zoom;

    // Sheet drop shadow & background
    ctx.fillStyle = "rgba(43, 40, 36, 0.08)";
    ctx.fillRect(sheetLeft + 4, sheetTop + 6, sheetPxW, sheetPxH);

    ctx.fillStyle = artwork.bg_color;
    ctx.fillRect(sheetLeft, sheetTop, sheetPxW, sheetPxH);

    // Compute visible cell bounds for viewport-culled drawing
    const visMinX = Math.max(
      artwork.min_x,
      Math.floor(-camera.x / camera.zoom) - 1
    );
    const visMaxX = Math.min(
      artwork.max_x,
      Math.ceil((viewportSize.width - camera.x) / camera.zoom) + 1
    );
    const visMinY = Math.max(
      artwork.min_y,
      Math.floor(-camera.y / camera.zoom) - 1
    );
    const visMaxY = Math.min(
      artwork.max_y,
      Math.ceil((viewportSize.height - camera.y) / camera.zoom) + 1
    );

    // Draw committed or replay pixels inside viewport
    if (replayPixelMap) {
      for (const [key, color] of replayPixelMap.entries()) {
        const [xs, ys] = key.split(",");
        const x = Number(xs);
        const y = Number(ys);
        if (x < visMinX || x > visMaxX || y < visMinY || y > visMaxY) continue;
        ctx.fillStyle = color;
        ctx.fillRect(
          Math.floor(camera.x + x * camera.zoom),
          Math.floor(camera.y + y * camera.zoom),
          Math.ceil(camera.zoom),
          Math.ceil(camera.zoom)
        );
      }
    } else {
      for (const px of pixels) {
        if (
          px.x < visMinX ||
          px.x > visMaxX ||
          px.y < visMinY ||
          px.y > visMaxY
        ) {
          continue;
        }
        ctx.fillStyle = px.color;
        ctx.fillRect(
          Math.floor(camera.x + px.x * camera.zoom),
          Math.floor(camera.y + px.y * camera.zoom),
          Math.ceil(camera.zoom),
          Math.ceil(camera.zoom)
        );
      }

      // Draw staged preview pixels
      for (const sp of stagedPixels) {
        const sx = Math.floor(camera.x + sp.x * camera.zoom);
        const sy = Math.floor(camera.y + sp.y * camera.zoom);
        const size = Math.ceil(camera.zoom);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sx, sy, size, size);

        // Highlight staged pixel border (warm amber if overwriting existing)
        const isOverwrite = pixelMap.has(pixelKey(sp.x, sp.y));
        ctx.strokeStyle = isOverwrite ? "#C95D63" : "#2B2824";
        ctx.lineWidth = Math.max(1.5, Math.min(2.5, camera.zoom * 0.14));
        ctx.strokeRect(sx + 0.5, sy + 0.5, Math.max(1, size - 1), Math.max(1, size - 1));
      }
    }

    // Draw subtle grid when zoomed in enough
    if (showGrid && camera.zoom >= 7) {
      ctx.strokeStyle = "rgba(43, 40, 36, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = visMinX; x <= visMaxX + 1; x++) {
        if (x < artwork.min_x || x > artwork.max_x + 1) continue;
        const px = Math.floor(camera.x + x * camera.zoom) + 0.5;
        ctx.moveTo(px, Math.max(sheetTop, 0));
        ctx.lineTo(px, Math.min(sheetTop + sheetPxH, viewportSize.height));
      }

      for (let y = visMinY; y <= visMaxY + 1; y++) {
        if (y < artwork.min_y || y > artwork.max_y + 1) continue;
        const py = Math.floor(camera.y + y * camera.zoom) + 0.5;
        ctx.moveTo(Math.max(sheetLeft, 0), py);
        ctx.lineTo(Math.min(sheetLeft + sheetPxW, viewportSize.width), py);
      }
      ctx.stroke();
    }

    // Sheet border
    ctx.strokeStyle = "#CFC5B6";
    ctx.lineWidth = 1;
    ctx.strokeRect(sheetLeft + 0.5, sheetTop + 0.5, sheetPxW, sheetPxH);

    // Hover indicator
    if (hoverCell && !replayOpen) {
      const hx = Math.floor(camera.x + hoverCell.x * camera.zoom);
      const hy = Math.floor(camera.y + hoverCell.y * camera.zoom);
      const size = Math.ceil(camera.zoom);
      ctx.strokeStyle = "rgba(43, 40, 36, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(hx + 0.5, hy + 0.5, Math.max(1, size - 1), Math.max(1, size - 1));
    }
  }, [
    viewportSize,
    camera,
    artwork.bg_color,
    artwork.min_x,
    artwork.max_x,
    artwork.min_y,
    artwork.max_y,
    sheetWidth,
    sheetHeight,
    pixels,
    pixelMap,
    stagedPixels,
    showGrid,
    hoverCell,
    replayOpen,
    replayPixelMap,
  ]);

  function clientToCell(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const cellX = Math.floor((localX - camera.x) / camera.zoom);
    const cellY = Math.floor((localY - camera.y) / camera.zoom);

    if (
      cellX < artwork.min_x ||
      cellX > artwork.max_x ||
      cellY < artwork.min_y ||
      cellY > artwork.max_y
    ) {
      return null;
    }
    return { x: cellX, y: cellY };
  }

  function handleCellAction(x: number, y: number) {
    if (replayOpen) return;

    if (tool === "eyedropper") {
      const staged = stagedMap.get(pixelKey(x, y));
      const existing = pixelMap.get(pixelKey(x, y));
      const sampled = staged?.color ?? existing?.color ?? artwork.bg_color;
      setSelectedColor(sampled);
      setTool("draw");
      return;
    }

    if (tool !== "draw" || !isMyTurn) return;

    setErrorMsg(null);
    const key = pixelKey(x, y);

    setStagedPixels((prev) => {
      const existingIdx = prev.findIndex((p) => pixelKey(p.x, p.y) === key);
      if (existingIdx !== -1) {
        // Clicking the same staged pixel with same color removes it; different color updates it
        if (prev[existingIdx].color === selectedColor) {
          return prev.filter((_, idx) => idx !== existingIdx);
        }
        const copy = [...prev];
        copy[existingIdx] = { x, y, color: selectedColor };
        return copy;
      }

      if (artwork.pixels_per_turn === 1) {
        return [{ x, y, color: selectedColor }];
      }

      if (prev.length >= artwork.pixels_per_turn) {
        setErrorMsg(
          `Up to ${artwork.pixels_per_turn} pixels allowed this turn. Submit or undo a pixel.`
        );
        return prev;
      }

      return [...prev, { x, y, color: selectedColor }];
    });
  }

  function handleMouseDown(e: ReactMouseEvent<HTMLCanvasElement>) {
    const shouldPan =
      tool === "pan" || spacePressed || e.button === 1 || e.button === 2;

    dragRef.current = {
      active: true,
      panning: shouldPan,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCamX: camera.x,
      startCamY: camera.y,
      moved: false,
    };
  }

  function handleMouseMove(e: ReactMouseEvent<HTMLCanvasElement>) {
    const cell = clientToCell(e.clientX, e.clientY);
    setHoverCell(cell);

    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startClientX;
    const dy = e.clientY - dragRef.current.startClientY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }

    if (dragRef.current.panning && dragRef.current.moved) {
      setCamera((prev) => ({
        ...prev,
        x: dragRef.current.startCamX + dx,
        y: dragRef.current.startCamY + dy,
      }));
    }
  }

  function handleMouseUp(e: ReactMouseEvent<HTMLCanvasElement>) {
    const wasPanning = dragRef.current.panning;
    const moved = dragRef.current.moved;
    dragRef.current.active = false;

    if (!moved && !wasPanning && e.button === 0) {
      const cell = clientToCell(e.clientX, e.clientY);
      if (cell) {
        handleCellAction(cell.x, cell.y);
      }
    }
  }

  function handleWheel(e: ReactWheelEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.14 : 0.88;
    setCamera((prev) => {
      const nextZoom = Math.min(48, Math.max(0.5, prev.zoom * factor));
      const worldX = (pointerX - prev.x) / prev.zoom;
      const worldY = (pointerY - prev.y) / prev.zoom;
      return {
        zoom: nextZoom,
        x: pointerX - worldX * nextZoom,
        y: pointerY - worldY * nextZoom,
      };
    });
  }

  function zoomBy(multiplier: number) {
    const centerX = viewportSize.width / 2;
    const centerY = viewportSize.height / 2;
    setCamera((prev) => {
      const nextZoom = Math.min(48, Math.max(0.5, prev.zoom * multiplier));
      const worldX = (centerX - prev.x) / prev.zoom;
      const worldY = (centerY - prev.y) / prev.zoom;
      return {
        zoom: nextZoom,
        x: centerX - worldX * nextZoom,
        y: centerY - worldY * nextZoom,
      };
    });
  }

  async function submitTurn(confirmOverwrite: boolean) {
    if (stagedPixels.length === 0 || submitting) return;
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const result = await commitTurn(stagedPixels, confirmOverwrite);
      if (result.status === "needs_confirmation") {
        setConflicts(result.conflicts);
        return;
      }
      setConflicts([]);
      setStagedPixels([]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not place pixels"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleExpand(direction: ExpandDirection) {
    setExpanding(true);
    setErrorMsg(null);
    try {
      await expandBounds(direction, expandAmount);
      setShowExpandMenu(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not expand canvas"
      );
    } finally {
      setExpanding(false);
    }
  }

  async function handleSaveTurnLimit() {
    setSavingTurnLimit(true);
    setErrorMsg(null);
    try {
      await updatePixelsPerTurn(turnLimitDraft);
      setShowTurnSettings(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not update turn size"
      );
    } finally {
      setSavingTurnLimit(false);
    }
  }

  async function copyInvite() {
    if (!artwork.invite_code) return;
    const url = `${window.location.origin}/invite/${artwork.invite_code}`;
    await navigator.clipboard.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
  }

  function handleExportPng() {
    const scale = Math.max(1, Math.min(16, Math.floor(1024 / Math.max(sheetWidth, sheetHeight))));
    const out = document.createElement("canvas");
    out.width = sheetWidth * scale;
    out.height = sheetHeight * scale;
    const ctx = out.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = artwork.bg_color;
    ctx.fillRect(0, 0, out.width, out.height);

    for (const px of pixels) {
      ctx.fillStyle = px.color;
      ctx.fillRect(
        (px.x - artwork.min_x) * scale,
        (px.y - artwork.min_y) * scale,
        scale,
        scale
      );
    }

    const link = document.createElement("a");
    link.download = `${artwork.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "pixel-away"}.png`;
    link.href = out.toDataURL("image/png");
    link.click();
  }

  const hoverInfo = useMemo(() => {
    if (!hoverCell) return null;
    const px = pixelMap.get(pixelKey(hoverCell.x, hoverCell.y));
    if (!px) return null;
    if (px.placed_by === currentUser.id) return "You";
    if (partner && px.placed_by === partner.id) return partner.display_name;
    return "Placed";
  }, [hoverCell, pixelMap, currentUser.id, partner]);

  let turnLabel = "Waiting for partner to join";
  let turnPillClass = "bg-[#F4EFE7] text-[#6E675F] border-[#E6DFD5]";
  if (isMyTurn) {
    turnLabel = "Your turn";
    turnPillClass = "bg-[#EFF5F0] text-[#3B5E44] border-[#C5DBC9]";
  } else if (artwork.partner_id && artwork.current_turn_user_id) {
    turnLabel = `${partner?.display_name ?? "Partner"}'s turn`;
    turnPillClass = "bg-[#FAF3EB] text-[#8F5538] border-[#EBD6C3]";
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#FAF7F2]">
      {/* Top Studio Header */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD5] bg-white px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/arts"
            className="flex items-center gap-1 rounded-xl border border-[#E6DFD5] px-2.5 py-1.5 text-xs font-medium text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Canvases
          </Link>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="max-w-[180px] truncate text-sm font-semibold text-[#2B2824] sm:max-w-xs sm:text-base">
                {artwork.title}
              </h1>
              <span className="hidden font-mono text-xs text-[#8C847A] sm:inline">
                {sheetWidth}×{sheetHeight}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#6E675F]">
              {partner ? (
                <span className="flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      partnerOnline ? "bg-[#5B7B65]" : "bg-[#CFC5B6]"
                    }`}
                  />
                  {partner.display_name}
                  {partnerOnline ? " is here" : ""}
                </span>
              ) : (
                <span>No partner yet</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-medium ${turnPillClass}`}
          >
            {turnLabel}
          </span>

          {!artwork.partner_id && artwork.invite_code && (
            <button
              type="button"
              onClick={copyInvite}
              className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:border-[#C8BFB2]"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#5B7B65]" />
                  Invite copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy invite link
                </>
              )}
            </button>
          )}

          {/* Turn size control (editable mid-drawing) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowTurnSettings((v) => !v);
                setShowExpandMenu(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#6E675F]" />
              <span className="font-mono">{artwork.pixels_per_turn}</span> px/turn
            </button>

            {showTurnSettings && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#E6DFD5] bg-white p-4 shadow-lg">
                <p className="text-xs font-semibold text-[#2B2824]">
                  Pixels per turn
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E675F]">
                  Change how many pixels can be edited in a single turn.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={turnLimitDraft}
                    onChange={(e) =>
                      setTurnLimitDraft(
                        Math.min(100, Math.max(1, Number(e.target.value) || 1))
                      )
                    }
                    className="w-20 rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] px-2.5 py-1.5 font-mono text-xs text-[#2B2824] focus:border-[#D97757] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={savingTurnLimit}
                    onClick={handleSaveTurnLimit}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#2B2824] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3F3B36] disabled:opacity-60"
                  >
                    {savingTurnLimit && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Update
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Expand sheet bounds */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowExpandMenu((v) => !v);
                setShowTurnSettings(false);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
            >
              <Expand className="h-3.5 w-3.5 text-[#6E675F]" />
              Expand sheet
            </button>

            {showExpandMenu && (
              <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#E6DFD5] bg-white p-4 shadow-lg">
                <p className="text-xs font-semibold text-[#2B2824]">
                  Extend canvas bounds
                </p>
                <p className="mt-0.5 text-[11px] text-[#6E675F]">
                  Grow the sheet without shifting existing pixels.
                </p>

                <div className="mt-3 flex items-center gap-1.5">
                  {[16, 32, 64, 128].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setExpandAmount(amt)}
                      className={`flex-1 rounded-lg border py-1 font-mono text-[11px] ${
                        expandAmount === amt
                          ? "border-[#2B2824] bg-[#2B2824] text-white"
                          : "border-[#E6DFD5] bg-[#FAF7F2] text-[#2B2824]"
                      }`}
                    >
                      +{amt}
                    </button>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 text-xs">
                  {(
                    [
                      ["top", "Top"],
                      ["bottom", "Bottom"],
                      ["left", "Left"],
                      ["right", "Right"],
                    ] as const
                  ).map(([dir, label]) => (
                    <button
                      key={dir}
                      type="button"
                      disabled={expanding}
                      onClick={() => handleExpand(dir)}
                      className="rounded-xl border border-[#E6DFD5] bg-[#FAF7F2] py-1.5 font-medium text-[#2B2824] hover:border-[#2B2824] disabled:opacity-50"
                    >
                      + {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={expanding}
                  onClick={() => handleExpand("all")}
                  className="mt-1.5 w-full rounded-xl bg-[#2B2824] py-1.5 text-xs font-medium text-white hover:bg-[#3F3B36] disabled:opacity-50"
                >
                  {expanding ? "Expanding..." : `Expand all sides (+${expandAmount})`}
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (replayOpen) {
                setReplayOpen(false);
                setReplayPlaying(false);
              } else {
                setReplayTurn(0);
                setReplayOpen(true);
                setReplayPlaying(artwork.turn_number > 0);
              }
            }}
            disabled={artwork.turn_number === 0}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40 ${
              replayOpen
                ? "border-[#2B2824] bg-[#2B2824] text-white"
                : "border-[#E6DFD5] bg-white text-[#2B2824] hover:bg-[#FAF7F2]"
            }`}
          >
            <Play className="h-3.5 w-3.5" />
            Replay
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            className="flex items-center gap-1.5 rounded-xl border border-[#E6DFD5] bg-white px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
            title="Download PNG"
          >
            <Download className="h-3.5 w-3.5 text-[#6E675F]" />
            PNG
          </button>
        </div>
      </header>

      {/* Main Canvas Area */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            dragRef.current.active = false;
            setHoverCell(null);
          }}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
          className={`h-full w-full block ${
            tool === "pan" || spacePressed
              ? "cursor-grab active:cursor-grabbing"
              : tool === "eyedropper"
                ? "cursor-crosshair"
                : isMyTurn
                  ? "cursor-crosshair"
                  : "cursor-default"
          }`}
        />

        {/* Top-left Coordinate & Zoom Controls */}
        <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-2">
          <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-[#E6DFD5] bg-white/95 p-1 shadow-xs backdrop-blur-xs">
            <button
              type="button"
              onClick={() => zoomBy(0.8)}
              className="rounded-xl p-1.5 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="min-w-[46px] text-center font-mono text-xs text-[#2B2824]">
              {Math.round(camera.zoom * 10) / 10}x
            </span>
            <button
              type="button"
              onClick={() => zoomBy(1.25)}
              className="rounded-xl p-1.5 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={fitToSheet}
              className="rounded-xl p-1.5 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
              title="Fit sheet to screen"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`rounded-xl p-1.5 ${
                showGrid
                  ? "bg-[#FAF7F2] text-[#2B2824]"
                  : "text-[#8C847A] hover:bg-[#FAF7F2]"
              }`}
              title="Toggle grid (G)"
            >
              <Grid3X3 className="h-4 w-4" />
            </button>
          </div>

          {hoverCell && (
            <div className="w-fit rounded-xl border border-[#E6DFD5] bg-white/90 px-2.5 py-1 font-mono text-[11px] text-[#6E675F] backdrop-blur-xs">
              ({hoverCell.x}, {hoverCell.y})
              {hoverInfo ? ` · ${hoverInfo}` : ""}
            </div>
          )}
        </div>

        {/* Inline Notice / Error */}
        {errorMsg && (
          <div className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-2xl border border-[#C95D63]/35 bg-white px-4 py-2 text-xs font-medium text-[#9E3A40] shadow-md">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Bottom Studio Dock OR Replay Controls */}
      {replayOpen ? (
        <div className="z-20 flex flex-wrap items-center justify-center gap-4 border-t border-[#E6DFD5] bg-white px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              if (replayTurn >= artwork.turn_number) {
                setReplayTurn(0);
              }
              setReplayPlaying((p) => !p);
            }}
            className="flex items-center gap-1.5 rounded-xl bg-[#2B2824] px-4 py-2 text-xs font-medium text-white hover:bg-[#3F3B36]"
          >
            {replayPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                Play
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setReplayPlaying(false);
              setReplayTurn(0);
            }}
            className="rounded-xl border border-[#E6DFD5] p-2 text-[#6E675F] hover:bg-[#FAF7F2]"
            title="Restart replay"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={artwork.turn_number}
              value={replayTurn}
              onChange={(e) => {
                setReplayPlaying(false);
                setReplayTurn(Number(e.target.value));
              }}
              className="w-48 accent-[#2B2824] sm:w-72"
            />
            <span className="font-mono text-xs text-[#6E675F]">
              Turn {replayTurn} / {artwork.turn_number}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setReplayOpen(false);
              setReplayPlaying(false);
            }}
            className="rounded-xl border border-[#E6DFD5] px-3 py-1.5 text-xs font-medium text-[#2B2824] hover:bg-[#FAF7F2]"
          >
            Back to Studio
          </button>
        </div>
      ) : (
        <footer className="z-20 border-t border-[#E6DFD5] bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
            {/* Tools */}
            <div className="flex items-center gap-1 rounded-2xl border border-[#E6DFD5] bg-[#FAF7F2] p-1">
              <button
                type="button"
                onClick={() => setTool("draw")}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                  tool === "draw"
                    ? "bg-white text-[#2B2824] shadow-xs"
                    : "text-[#6E675F] hover:text-[#2B2824]"
                }`}
                title="Draw (B)"
              >
                <Pencil className="h-3.5 w-3.5" />
                Paint
              </button>
              <button
                type="button"
                onClick={() => setTool("pan")}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                  tool === "pan"
                    ? "bg-white text-[#2B2824] shadow-xs"
                    : "text-[#6E675F] hover:text-[#2B2824]"
                }`}
                title="Pan (H or hold Space)"
              >
                <Hand className="h-3.5 w-3.5" />
                Pan
              </button>
              <button
                type="button"
                onClick={() => setTool("eyedropper")}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium ${
                  tool === "eyedropper"
                    ? "bg-white text-[#2B2824] shadow-xs"
                    : "text-[#6E675F] hover:text-[#2B2824]"
                }`}
                title="Eyedropper (I)"
              >
                <Pipette className="h-3.5 w-3.5" />
                Pick
              </button>
            </div>

            {/* Palette Swatches */}
            <div className="flex flex-wrap items-center gap-1.5">
              {STUDIO_PALETTE.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => {
                    setSelectedColor(swatch);
                    if (tool === "eyedropper") setTool("draw");
                  }}
                  aria-label={`Color ${swatch}`}
                  className={`h-6 w-6 rounded-lg border transition-transform ${
                    selectedColor.toUpperCase() === swatch.toUpperCase()
                      ? "scale-110 border-[#2B2824] ring-2 ring-[#2B2824]/20"
                      : "border-[#DDD5C9] hover:scale-105"
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}

              <label
                className="flex h-6 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E6DFD5] bg-[#FAF7F2] px-2 text-[11px] font-mono text-[#6E675F] hover:border-[#C8BFB2]"
                title="Custom color"
              >
                <input
                  type="color"
                  value={selectedColor}
                  onChange={(e) => {
                    setSelectedColor(e.target.value.toUpperCase());
                    if (tool === "eyedropper") setTool("draw");
                  }}
                  className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                />
                {selectedColor}
              </label>
            </div>

            {/* Turn Commit Controls */}
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[#6E675F]">
                {stagedPixels.length} / {artwork.pixels_per_turn}
              </span>

              {stagedPixels.length > 0 && (
                <button
                  type="button"
                  onClick={() => setStagedPixels((prev) => prev.slice(0, -1))}
                  className="rounded-xl border border-[#E6DFD5] p-2 text-[#6E675F] hover:bg-[#FAF7F2] hover:text-[#2B2824]"
                  title="Undo staged pixel (Ctrl+Z)"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                disabled={
                  !isMyTurn || stagedPixels.length === 0 || submitting
                }
                onClick={() => submitTurn(false)}
                className="flex items-center gap-2 rounded-xl bg-[#2B2824] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#3F3B36] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isMyTurn
                  ? `Place ${stagedPixels.length || ""} Pixel${stagedPixels.length === 1 ? "" : "s"}`
                  : artwork.partner_id
                    ? "Waiting for turn"
                    : "Waiting for partner"}
              </button>
            </div>
          </div>
        </footer>
      )}

      <OverwriteConfirmModal
        conflicts={conflicts}
        loading={submitting}
        onCancel={() => setConflicts([])}
        onConfirm={() => submitTurn(true)}
      />
    </div>
  );
}
