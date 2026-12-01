"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Compass, Grid3X3, Map as MapIcon, Maximize2, Minimize2, Sparkles, X, ZoomIn, ZoomOut } from "lucide-react";
import { formatRelativeTime } from "@/lib/format";
import { pixelKey } from "@/hooks/useArtworkStudio";
import {
  computeBounds,
  computeFitCamera,
  type CameraState,
  type CanvasRipple,
  type RecentTurnInfo,
  type ToolMode,
} from "@/components/canvas/studioUtils";
import type { PixelDTO, ProfileDTO, StagedPixel } from "@/types/pixelaway";

export interface FocusRequest {
  points: Array<{ x: number; y: number }>;
  id: number;
}

interface CanvasViewportProps {
  bgColor: string;
  darkPaper: boolean;
  pixels: PixelDTO[];
  pixelMap: Map<string, PixelDTO>;
  stagedPixels: StagedPixel[];
  stagedMap: Map<string, StagedPixel>;
  replayOpen: boolean;
  replayPixelMap: Map<string, string> | null;
  selectedColor: string;
  tool: ToolMode;
  spacePressed: boolean;
  showGrid: boolean;
  onToggleGrid: () => void;
  isMyTurn: boolean;
  pixelsPerTurn: number;
  currentUserId: string;
  partner: ProfileDTO | null;
  latestPartnerTurn: RecentTurnInfo | null;
  highlightLastTurn: boolean;
  onHideLastTurn: () => void;
  onFocusLastTurn: () => void;
  partnerArrivalCount: number | null;
  onDismissArrivalToast: () => void;
  focusRequest: FocusRequest | null;
  errorMsg: string | null;
  onCellAction: (x: number, y: number, addOnly?: boolean) => void;
  overlay?: ReactNode;
}

export function CanvasViewport({
  bgColor,
  darkPaper,
  pixels,
  pixelMap,
  stagedPixels,
  stagedMap,
  replayOpen,
  replayPixelMap,
  selectedColor,
  tool,
  spacePressed,
  showGrid,
  onToggleGrid,
  isMyTurn,
  pixelsPerTurn,
  currentUserId,
  partner,
  latestPartnerTurn,
  highlightLastTurn,
  onHideLastTurn,
  onFocusLastTurn,
  partnerArrivalCount,
  onDismissArrivalToast,
  focusRequest,
  errorMsg,
  onCellAction,
  overlay,
}: CanvasViewportProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [viewportSize, setViewportSize] = useState({ width: 800, height: 600 });
  const viewportSizeRef = useRef(viewportSize);
  viewportSizeRef.current = viewportSize;
  const [camera, setCamera] = useState<CameraState>({ x: 0, y: 0, zoom: 20 });
  const cameraRef = useRef<CameraState>(camera);
  cameraRef.current = camera;

  const hasFittedOnce = useRef(false);
  const glideRafRef = useRef<number | null>(null);

  const [showMinimap, setShowMinimap] = useState(true);
  const minimapDraggingRef = useRef(false);

  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(
    null
  );

  // Tactile placement ripples rendered via rAF only while active
  const ripplesRef = useRef<CanvasRipple[]>([]);
  const prevStagedKeysRef = useRef<Set<string>>(new Set());
  const [rippleTick, setRippleTick] = useState(0);
  const rippleRafRef = useRef<number | null>(null);

  // Active pointers for mouse, touch drag, and two-finger pinch-to-zoom
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startZoom: number;
    startWorldX: number;
    startWorldY: number;
  }>({
    active: false,
    startDist: 0,
    startZoom: 20,
    startWorldX: 0,
    startWorldY: 0,
  });

  const dragRef = useRef<{
    active: boolean;
    panning: boolean;
    painting: boolean;
    startClientX: number;
    startClientY: number;
    startCamX: number;
    startCamY: number;
    moved: boolean;
    paintedKeys: Set<string>;
  }>({
    active: false,
    panning: false,
    painting: false,
    startClientX: 0,
    startClientY: 0,
    startCamX: 0,
    startCamY: 0,
    moved: false,
    paintedKeys: new Set(),
  });

  const cancelGlide = useCallback(() => {
    if (glideRafRef.current !== null) {
      cancelAnimationFrame(glideRafRef.current);
      glideRafRef.current = null;
    }
  }, []);

  const glideToCamera = useCallback(
    (target: CameraState) => {
      cancelGlide();
      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        setCamera(target);
        return;
      }

      const start = { ...cameraRef.current };
      const startTime = performance.now();
      const duration = 340;

      function step(now: number) {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setCamera({
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased,
          zoom: start.zoom + (target.zoom - start.zoom) * eased,
        });
        if (t < 1) {
          glideRafRef.current = requestAnimationFrame(step);
        } else {
          glideRafRef.current = null;
        }
      }

      glideRafRef.current = requestAnimationFrame(step);
    },
    [cancelGlide]
  );

  const fitToArtwork = useCallback(
    (instant = false) => {
      if (viewportSize.width <= 0 || viewportSize.height <= 0) return;
      const points = [...pixels, ...stagedPixels];
      const target = computeFitCamera(viewportSize, points);
      if (instant) {
        cancelGlide();
        setCamera(target);
      } else {
        glideToCamera(target);
      }
    },
    [viewportSize, pixels, stagedPixels, cancelGlide, glideToCamera]
  );

  // Glide to requested points (e.g. when clicking a turn in TurnActivityPanel)
  useEffect(() => {
    if (!focusRequest || focusRequest.points.length === 0) return;
    const size = viewportSizeRef.current;
    const target = computeFitCamera(size, focusRequest.points);
    const bounds = computeBounds(focusRequest.points);
    if (!bounds) {
      glideToCamera(target);
      return;
    }
    const finalZoom = Math.min(24, Math.max(10, target.zoom));
    const centerX = (bounds.minX + bounds.maxX + 1) / 2;
    const centerY = (bounds.minY + bounds.maxY + 1) / 2;
    glideToCamera({
      zoom: finalZoom,
      x: size.width / 2 - centerX * finalZoom,
      y: size.height / 2 - centerY * finalZoom,
    });
  }, [focusRequest, glideToCamera]);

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
      fitToArtwork(true);
    }
  }, [viewportSize.width, fitToArtwork]);

  useEffect(() => {
    return () => {
      cancelGlide();
      if (rippleRafRef.current !== null) {
        cancelAnimationFrame(rippleRafRef.current);
      }
    };
  }, [cancelGlide]);

  // Spawn soft ripples when new cells are staged
  useEffect(() => {
    const nextKeys = new Set<string>();
    const newlyAdded: StagedPixel[] = [];

    for (const sp of stagedPixels) {
      const key = pixelKey(sp.x, sp.y);
      nextKeys.add(key);
      if (!prevStagedKeysRef.current.has(key)) {
        newlyAdded.push(sp);
      }
    }
    prevStagedKeysRef.current = nextKeys;

    if (newlyAdded.length === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const now = performance.now();
    for (const sp of newlyAdded) {
      ripplesRef.current.push({
        x: sp.x,
        y: sp.y,
        color: sp.color,
        createdAt: now,
      });
    }

    if (rippleRafRef.current === null) {
      const animateRipples = () => {
        const current = performance.now();
        ripplesRef.current = ripplesRef.current.filter(
          (r) => current - r.createdAt < 540
        );
        setRippleTick((t) => (t + 1) % 10000);
        if (ripplesRef.current.length > 0) {
          rippleRafRef.current = requestAnimationFrame(animateRipples);
        } else {
          rippleRafRef.current = null;
        }
      };
      rippleRafRef.current = requestAnimationFrame(animateRipples);
    }
  }, [stagedPixels]);

  // Non-passive native wheel listener so pinch/scroll zoom never zooms the browser page
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      cancelGlide();
      const rect = canvas!.getBoundingClientRect();
      const pointerX = e.clientX - rect.left;
      const pointerY = e.clientY - rect.top;

      const factor = e.deltaY < 0 ? 1.13 : 0.885;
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

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [cancelGlide]);

  const zoomBy = useCallback(
    (multiplier: number) => {
      const centerX = viewportSize.width / 2;
      const centerY = viewportSize.height / 2;
      const prev = cameraRef.current;
      const nextZoom = Math.min(48, Math.max(0.5, prev.zoom * multiplier));
      const worldX = (centerX - prev.x) / prev.zoom;
      const worldY = (centerY - prev.y) / prev.zoom;
      glideToCamera({
        zoom: nextZoom,
        x: centerX - worldX * nextZoom,
        y: centerY - worldY * nextZoom,
      });
    },
    [viewportSize.width, viewportSize.height, glideToCamera]
  );

  // Check whether any painted pixels are currently visible in viewport
  const allPointsBounds = useMemo(
    () => computeBounds([...pixels, ...stagedPixels]),
    [pixels, stagedPixels]
  );
  const artworkBounds = useMemo(() => computeBounds(pixels), [pixels]);

  const artworkOffscreen = useMemo(() => {
    if (!artworkBounds || pixels.length === 0 || replayOpen) return false;
    const visMinX = Math.floor(-camera.x / camera.zoom) - 1;
    const visMaxX = Math.ceil((viewportSize.width - camera.x) / camera.zoom) + 1;
    const visMinY = Math.floor(-camera.y / camera.zoom) - 1;
    const visMaxY =
      Math.ceil((viewportSize.height - camera.y) / camera.zoom) + 1;

    return (
      artworkBounds.maxX < visMinX ||
      artworkBounds.minX > visMaxX ||
      artworkBounds.maxY < visMinY ||
      artworkBounds.minY > visMaxY
    );
  }, [artworkBounds, pixels.length, replayOpen, camera, viewportSize]);

  // Draw unbounded dynamic pixel sheet
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(viewportSize.width * dpr));
    canvas.height = Math.max(1, Math.floor(viewportSize.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Fill entire viewport with paper tone — no fixed walls
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, viewportSize.width, viewportSize.height);

    const visMinX = Math.floor(-camera.x / camera.zoom) - 1;
    const visMaxX = Math.ceil((viewportSize.width - camera.x) / camera.zoom) + 1;
    const visMinY = Math.floor(-camera.y / camera.zoom) - 1;
    const visMaxY =
      Math.ceil((viewportSize.height - camera.y) / camera.zoom) + 1;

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
        const isHighlighted =
          highlightLastTurn &&
          latestPartnerTurn &&
          latestPartnerTurn.keys.has(pixelKey(px.x, px.y));

        ctx.save();
        if (highlightLastTurn && latestPartnerTurn && !isHighlighted) {
          ctx.globalAlpha = 0.62;
        }
        ctx.fillStyle = px.color;
        ctx.fillRect(
          Math.floor(camera.x + px.x * camera.zoom),
          Math.floor(camera.y + px.y * camera.zoom),
          Math.ceil(camera.zoom),
          Math.ceil(camera.zoom)
        );
        ctx.restore();

        // Optional soft highlight around partner's latest turn
        if (isHighlighted) {
          const lx = Math.floor(camera.x + px.x * camera.zoom);
          const ly = Math.floor(camera.y + px.y * camera.zoom);
          const size = Math.ceil(camera.zoom);
          ctx.strokeStyle = "rgba(217, 119, 87, 0.92)";
          ctx.lineWidth = Math.max(1.5, Math.min(3, camera.zoom * 0.14));
          ctx.strokeRect(
            lx + 0.5,
            ly + 0.5,
            Math.max(1, size - 1),
            Math.max(1, size - 1)
          );
        }
      }

      // Draw staged preview pixels
      for (const sp of stagedPixels) {
        const sx = Math.floor(camera.x + sp.x * camera.zoom);
        const sy = Math.floor(camera.y + sp.y * camera.zoom);
        const size = Math.ceil(camera.zoom);
        ctx.fillStyle = sp.color;
        ctx.fillRect(sx, sy, size, size);

        const isOverwrite = pixelMap.has(pixelKey(sp.x, sp.y));
        ctx.strokeStyle = isOverwrite
          ? "#C95D63"
          : darkPaper
            ? "#FFFFFF"
            : "#2B2824";
        ctx.lineWidth = Math.max(1.5, Math.min(2.5, camera.zoom * 0.14));
        ctx.strokeRect(
          sx + 0.5,
          sy + 0.5,
          Math.max(1, size - 1),
          Math.max(1, size - 1)
        );
      }
    }

    // Subtle infinite grid across visible area when zoomed in
    if (showGrid && camera.zoom >= 7) {
      ctx.strokeStyle = darkPaper
        ? "rgba(255, 255, 255, 0.075)"
        : "rgba(43, 40, 36, 0.065)";
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = visMinX; x <= visMaxX; x++) {
        const px = Math.floor(camera.x + x * camera.zoom) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, viewportSize.height);
      }

      for (let y = visMinY; y <= visMaxY; y++) {
        const py = Math.floor(camera.y + y * camera.zoom) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(viewportSize.width, py);
      }
      ctx.stroke();
    }

    // Subtle origin anchor dot at (0, 0) when canvas is still empty
    if (pixels.length === 0 && stagedPixels.length === 0 && !replayOpen) {
      const ox = Math.floor(camera.x + 0.5 * camera.zoom);
      const oy = Math.floor(camera.y + 0.5 * camera.zoom);
      ctx.fillStyle = darkPaper
        ? "rgba(255, 255, 255, 0.28)"
        : "rgba(43, 40, 36, 0.22)";
      ctx.beginPath();
      ctx.arc(
        ox,
        oy,
        Math.max(2, Math.min(4, camera.zoom * 0.16)),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // Translucent hover color preview + subtle outline
    if (hoverCell && !replayOpen) {
      const hx = Math.floor(camera.x + hoverCell.x * camera.zoom);
      const hy = Math.floor(camera.y + hoverCell.y * camera.zoom);
      const size = Math.ceil(camera.zoom);

      if (
        tool === "draw" &&
        isMyTurn &&
        !spacePressed &&
        !stagedMap.has(pixelKey(hoverCell.x, hoverCell.y))
      ) {
        ctx.save();
        ctx.globalAlpha = 0.36;
        ctx.fillStyle = selectedColor;
        ctx.fillRect(hx, hy, size, size);
        ctx.restore();
      }

      ctx.strokeStyle = darkPaper
        ? "rgba(255, 255, 255, 0.6)"
        : "rgba(43, 40, 36, 0.48)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        hx + 0.5,
        hy + 0.5,
        Math.max(1, size - 1),
        Math.max(1, size - 1)
      );
    }

    // Soft expanding placement ripples
    if (!replayOpen && ripplesRef.current.length > 0) {
      const now = performance.now();
      for (const ripple of ripplesRef.current) {
        const progress = Math.min(1, (now - ripple.createdAt) / 540);
        const eased = 1 - Math.pow(1 - progress, 3);
        const cx = camera.x + (ripple.x + 0.5) * camera.zoom;
        const cy = camera.y + (ripple.y + 0.5) * camera.zoom;
        const radius = camera.zoom * (0.5 + eased * 1.15);

        ctx.save();
        ctx.globalAlpha = (1 - progress) * 0.45;
        ctx.strokeStyle = ripple.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }, [
    viewportSize,
    camera,
    bgColor,
    darkPaper,
    pixels,
    pixelMap,
    stagedPixels,
    stagedMap,
    showGrid,
    hoverCell,
    tool,
    isMyTurn,
    spacePressed,
    selectedColor,
    replayOpen,
    replayPixelMap,
    highlightLastTurn,
    latestPartnerTurn,
    rippleTick,
  ]);

  // Draw lightweight minimap when painted pixels exist
  const minimapTransform = useMemo(() => {
    if (!allPointsBounds) return null;
    const size = 104;
    const pad = 6;
    const spanX = Math.max(12, allPointsBounds.maxX - allPointsBounds.minX + 1 + pad * 2);
    const spanY = Math.max(12, allPointsBounds.maxY - allPointsBounds.minY + 1 + pad * 2);
    const scale = Math.min(size / spanX, size / spanY);
    const originX =
      (allPointsBounds.minX + allPointsBounds.maxX + 1) / 2 - size / (2 * scale);
    const originY =
      (allPointsBounds.minY + allPointsBounds.maxY + 1) / 2 - size / (2 * scale);
    return { size, scale, originX, originY };
  }, [allPointsBounds]);

  useEffect(() => {
    const mini = minimapCanvasRef.current;
    if (!mini || !minimapTransform || !showMinimap || replayOpen) return;
    const ctx = mini.getContext("2d");
    if (!ctx) return;

    const { size, scale, originX, originY } = minimapTransform;
    const dpr = window.devicePixelRatio || 1;
    mini.width = size * dpr;
    mini.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, size, size);

    for (const px of pixels) {
      ctx.fillStyle = px.color;
      ctx.fillRect(
        (px.x - originX) * scale,
        (px.y - originY) * scale,
        Math.max(1.5, scale),
        Math.max(1.5, scale)
      );
    }

    for (const sp of stagedPixels) {
      ctx.fillStyle = sp.color;
      ctx.fillRect(
        (sp.x - originX) * scale,
        (sp.y - originY) * scale,
        Math.max(2, scale),
        Math.max(2, scale)
      );
    }

    // Current viewport indicator rectangle
    const visMinX = -camera.x / camera.zoom;
    const visMinY = -camera.y / camera.zoom;
    const visW = viewportSize.width / camera.zoom;
    const visH = viewportSize.height / camera.zoom;

    ctx.strokeStyle = darkPaper
      ? "rgba(255, 255, 255, 0.72)"
      : "rgba(43, 40, 36, 0.65)";
    ctx.lineWidth = 1.25;
    ctx.strokeRect(
      (visMinX - originX) * scale,
      (visMinY - originY) * scale,
      visW * scale,
      visH * scale
    );
  }, [
    minimapTransform,
    showMinimap,
    replayOpen,
    bgColor,
    darkPaper,
    pixels,
    stagedPixels,
    camera,
    viewportSize,
  ]);

  function panToMinimapPoint(clientX: number, clientY: number) {
    const mini = minimapCanvasRef.current;
    if (!mini || !minimapTransform) return;
    const rect = mini.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    const worldX = minimapTransform.originX + lx / minimapTransform.scale;
    const worldY = minimapTransform.originY + ly / minimapTransform.scale;

    cancelGlide();
    setCamera((prev) => ({
      ...prev,
      x: viewportSize.width / 2 - worldX * prev.zoom,
      y: viewportSize.height / 2 - worldY * prev.zoom,
    }));
  }

  function clientToCell(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: Math.floor((localX - cam.x) / cam.zoom),
      y: Math.floor((localY - cam.y) / cam.zoom),
    };
  }

  function handlePointerDown(e: ReactPointerEvent<HTMLCanvasElement>) {
    cancelGlide();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture issues
    }

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const rect = e.currentTarget.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const cam = cameraRef.current;

      dragRef.current.active = false;
      dragRef.current.painting = false;

      pinchRef.current = {
        active: true,
        startDist: Math.max(10, dist),
        startZoom: cam.zoom,
        startWorldX: (midX - cam.x) / cam.zoom,
        startWorldY: (midY - cam.y) / cam.zoom,
      };
      return;
    }

    if (pointersRef.current.size === 1) {
      const shouldPan =
        tool === "pan" ||
        spacePressed ||
        e.button === 1 ||
        e.button === 2 ||
        (e.pointerType === "touch" && !isMyTurn);

      const canDragPaint =
        !shouldPan &&
        !replayOpen &&
        tool === "draw" &&
        isMyTurn &&
        e.button === 0 &&
        pixelsPerTurn > 1;

      dragRef.current = {
        active: true,
        panning: shouldPan,
        painting: canDragPaint,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startCamX: cameraRef.current.x,
        startCamY: cameraRef.current.y,
        moved: false,
        paintedKeys: new Set(),
      };
    }
  }

  function handlePointerMove(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch zoom & pan
    if (pinchRef.current.active && pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const rect = e.currentTarget.getBoundingClientRect();
      const midX = (pts[0].x + pts[1].x) / 2 - rect.left;
      const midY = (pts[0].y + pts[1].y) / 2 - rect.top;
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);

      const nextZoom = Math.min(
        48,
        Math.max(
          0.5,
          pinchRef.current.startZoom * (dist / pinchRef.current.startDist)
        )
      );

      setCamera({
        zoom: nextZoom,
        x: midX - pinchRef.current.startWorldX * nextZoom,
        y: midY - pinchRef.current.startWorldY * nextZoom,
      });
      return;
    }

    const cell = clientToCell(e.clientX, e.clientY);
    if (e.pointerType !== "touch") {
      setHoverCell(cell);
    }

    if (!dragRef.current.active) return;

    const dx = e.clientX - dragRef.current.startClientX;
    const dy = e.clientY - dragRef.current.startClientY;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      if (!dragRef.current.moved && dragRef.current.painting) {
        const startCell = clientToCell(
          dragRef.current.startClientX,
          dragRef.current.startClientY
        );
        if (startCell) {
          const startKey = pixelKey(startCell.x, startCell.y);
          dragRef.current.paintedKeys.add(startKey);
          onCellAction(startCell.x, startCell.y, true);
        }
      }
      dragRef.current.moved = true;
    }

    if (dragRef.current.panning && dragRef.current.moved) {
      setCamera((prev) => ({
        ...prev,
        x: dragRef.current.startCamX + dx,
        y: dragRef.current.startCamY + dy,
      }));
      return;
    }

    if (dragRef.current.painting && dragRef.current.moved && cell) {
      const key = pixelKey(cell.x, cell.y);
      if (!dragRef.current.paintedKeys.has(key)) {
        dragRef.current.paintedKeys.add(key);
        onCellAction(cell.x, cell.y, true);
      }
    }
  }

  function handlePointerUp(e: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(e.pointerId);

    if (pinchRef.current.active) {
      if (pointersRef.current.size < 2) {
        pinchRef.current.active = false;
      }
      return;
    }

    const wasPanning = dragRef.current.panning;
    const moved = dragRef.current.moved;
    dragRef.current.active = false;
    dragRef.current.painting = false;

    if (!moved && !wasPanning && (e.button === 0 || e.pointerType === "touch")) {
      const cell = clientToCell(e.clientX, e.clientY);
      if (cell) {
        onCellAction(cell.x, cell.y, false);
      }
    }
  }

  function handlePointerCancel(e: ReactPointerEvent<HTMLCanvasElement>) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchRef.current.active = false;
    }
    dragRef.current.active = false;
    dragRef.current.painting = false;
  }

  const hoverInfo = useMemo(() => {
    if (!hoverCell) return null;
    const px = pixelMap.get(pixelKey(hoverCell.x, hoverCell.y));
    if (!px) return null;
    if (px.placed_by === currentUserId) return "You";
    if (partner && px.placed_by === partner.id) return partner.display_name;
    return "Placed";
  }, [hoverCell, pixelMap, currentUserId, partner]);

  return (
    <div ref={containerRef} className="relative flex-1 overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onPointerLeave={() => {
          setHoverCell(null);
        }}
        onContextMenu={(e) => e.preventDefault()}
        className={`block h-full w-full touch-none ${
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
        <div className="pointer-events-auto flex items-center gap-1 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] p-1 shadow-[var(--shadow-soft)] backdrop-blur-md">
          <button
            type="button"
            onClick={() => zoomBy(0.8)}
            className="calm-transition rounded-xl p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            title="Zoom out"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-xs text-[var(--ink-primary)]">
            {Math.round(camera.zoom * 10) / 10}x
          </span>
          <button
            type="button"
            onClick={() => zoomBy(1.25)}
            className="calm-transition rounded-xl p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            title="Zoom in"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fitToArtwork(false)}
            className="calm-transition rounded-xl p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            title="Center artwork"
            aria-label="Center artwork"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleGrid}
            className={`calm-transition rounded-xl p-1.5 ${
              showGrid
                ? "bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                : "text-[var(--ink-muted)] hover:bg-[var(--bg-hover)]"
            }`}
            title="Toggle grid (G)"
            aria-label="Toggle grid"
          >
            <Grid3X3 className="h-4 w-4" />
          </button>
        </div>

        {hoverCell && (
          <div className="w-fit rounded-xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)] backdrop-blur-md">
            ({hoverCell.x}, {hoverCell.y})
            {hoverInfo ? ` · ${hoverInfo}` : ""}
          </div>
        )}
      </div>

      {/* Lightweight Minimap */}
      {minimapTransform && !replayOpen && (
        <div className="absolute bottom-4 right-4 z-10 hidden sm:block">
          {showMinimap ? (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] p-1.5 shadow-[var(--shadow-soft)] backdrop-blur-md">
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="text-[10px] font-medium text-[var(--ink-muted)]">
                  Map
                </span>
                <button
                  type="button"
                  onClick={() => setShowMinimap(false)}
                  className="rounded p-0.5 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                  title="Hide minimap"
                  aria-label="Hide minimap"
                >
                  <Minimize2 className="h-3 w-3" />
                </button>
              </div>
              <canvas
                ref={minimapCanvasRef}
                onPointerDown={(e) => {
                  minimapDraggingRef.current = true;
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  panToMinimapPoint(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (minimapDraggingRef.current) {
                    panToMinimapPoint(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={() => {
                  minimapDraggingRef.current = false;
                }}
                onPointerCancel={() => {
                  minimapDraggingRef.current = false;
                }}
                className="block h-[104px] w-[104px] cursor-pointer touch-none rounded-xl border border-[var(--border-soft)]"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowMinimap(true)}
              className="calm-transition flex items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] shadow-[var(--shadow-soft)] backdrop-blur-md hover:text-[var(--ink-primary)]"
              title="Show minimap"
            >
              <MapIcon className="h-3.5 w-3.5" />
              Map
            </button>
          )}
        </div>
      )}

      {/* Offscreen Artwork Nudge */}
      {artworkOffscreen && (
        <button
          type="button"
          onClick={() => fitToArtwork(false)}
          className="animate-gentle-in calm-transition absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-4 py-1.5 text-xs font-medium text-[var(--ink-primary)] shadow-[var(--shadow-soft)] backdrop-blur-md hover:bg-[var(--bg-paper)]"
        >
          <Compass className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
          Return to drawing
        </button>
      )}

      {/* Gentle empty-canvas hint */}
      {pixels.length === 0 && stagedPixels.length === 0 && !replayOpen && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--border-soft)] bg-[var(--bg-paper-glass)] px-4 py-1.5 text-xs text-[var(--ink-secondary)] shadow-[var(--shadow-soft)] backdrop-blur-md">
          Click any square to begin · Pan anywhere to grow your sheet
        </div>
      )}

      {/* Last-turn spotlight pill */}
      {highlightLastTurn && latestPartnerTurn && !replayOpen && (
        <div className="animate-gentle-in absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--badge-active-border)] bg-[var(--bg-paper-glass)] py-1 pl-3 pr-1.5 text-xs text-[var(--ink-primary)] shadow-[var(--shadow-soft)] backdrop-blur-md">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent-warm)]" />
          <span className="whitespace-nowrap">
            {partner?.display_name ?? "Partner"} · {latestPartnerTurn.count} px (
            {formatRelativeTime(latestPartnerTurn.createdAt) || "recent"})
          </span>
          <button
            type="button"
            onClick={onFocusLastTurn}
            className="calm-transition rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium hover:bg-[var(--bg-hover)]"
          >
            Focus
          </button>
          <button
            type="button"
            onClick={onHideLastTurn}
            className="calm-transition rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            aria-label="Hide last turn spotlight"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Live partner turn arrival notification */}
      {partnerArrivalCount !== null && !highlightLastTurn && !replayOpen && (
        <div className="animate-gentle-in absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-[var(--badge-turn-border)] bg-[var(--bg-paper-glass)] py-1.5 pl-3.5 pr-2 text-xs text-[var(--ink-primary)] shadow-[var(--shadow-float)] backdrop-blur-md">
          <span className="animate-breathe h-2 w-2 rounded-full bg-[var(--accent-sage)]" />
          <span>
            {partner?.display_name ?? "Partner"} placed {partnerArrivalCount}{" "}
            {partnerArrivalCount === 1 ? "pixel" : "pixels"}
          </span>
          <button
            type="button"
            onClick={() => {
              onFocusLastTurn();
              onDismissArrivalToast();
            }}
            className="calm-transition rounded-full bg-[var(--btn-primary-bg)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--btn-primary-ink)] hover:bg-[var(--btn-primary-hover)]"
          >
            View
          </button>
          <button
            type="button"
            onClick={onDismissArrivalToast}
            className="rounded-full p-1 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            aria-label="Dismiss notification"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Inline Notice / Error */}
      {errorMsg && (
        <div className="animate-gentle-in absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-2xl border border-[var(--alert-error-border)] bg-[var(--alert-error-bg)] px-4 py-2 text-xs font-medium text-[var(--alert-error-ink)] shadow-[var(--shadow-float)]">
          {errorMsg}
        </div>
      )}

      {overlay}
    </div>
  );
}
