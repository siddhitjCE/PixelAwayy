"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { getSoundEnabled, playPickChime } from "@/lib/calmAudio";

export interface CanvasTransitionOptions {
  artworkId: string;
  bgColor?: string;
  previewPixels?: Array<{ x: number; y: number; color: string }>;
  sourceCanvas?: HTMLCanvasElement | null;
}

interface CanvasTransitionContextValue {
  startCanvasTransition: (options: CanvasTransitionOptions) => void;
  notifyCanvasReady: (artworkId: string) => void;
}

const CanvasTransitionContext = createContext<CanvasTransitionContextValue>({
  startCanvasTransition: () => {},
  notifyCanvasReady: () => {},
});

interface ActiveTransition {
  artworkId: string;
  bgColor: string;
  previewPixels: Array<{ x: number; y: number; color: string }>;
  thumbSnapshot: ImageData | null;
  startedAt: number;
}

interface ThemePaletteSnapshot {
  canvas: string;
  paper: string;
  subtle: string;
  accentWarm: string;
  accentSage: string;
  ink: string;
}

function readThemePalette(): ThemePaletteSnapshot {
  if (typeof window === "undefined") {
    return {
      canvas: "#faf7f2",
      paper: "#fffdf9",
      subtle: "#f2ece3",
      accentWarm: "#d97757",
      accentSage: "#5b7b65",
      ink: "#2b2824",
    };
  }
  const cs = getComputedStyle(document.documentElement);
  return {
    canvas: cs.getPropertyValue("--bg-canvas").trim() || "#faf7f2",
    paper: cs.getPropertyValue("--bg-paper").trim() || "#fffdf9",
    subtle: cs.getPropertyValue("--bg-subtle").trim() || "#f2ece3",
    accentWarm: cs.getPropertyValue("--accent-warm").trim() || "#d97757",
    accentSage: cs.getPropertyValue("--accent-sage").trim() || "#5b7b65",
    ink: cs.getPropertyValue("--ink-primary").trim() || "#2b2824",
  };
}

function isDarkHexColor(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 130;
}

function captureThumbnailPixels(
  canvas?: HTMLCanvasElement | null
): ImageData | null {
  if (!canvas || canvas.width === 0 || canvas.height === 0) return null;
  try {
    const tmp = document.createElement("canvas");
    const size = 24;
    tmp.width = size;
    tmp.height = size;
    const tCtx = tmp.getContext("2d");
    if (!tCtx) return null;
    tCtx.imageSmoothingEnabled = false;
    tCtx.drawImage(canvas, 0, 0, size, size);
    return tCtx.getImageData(0, 0, size, size);
  } catch {
    return null;
  }
}

export function CanvasTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [active, setActive] = useState<ActiveTransition | null>(null);
  const activeRef = useRef<ActiveTransition | null>(null);
  activeRef.current = active;

  const readyArtworkIdRef = useRef<string | null>(null);
  const safetyTimerRef = useRef<number | null>(null);

  const stageBackdropRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const cleanupTransition = useCallback(() => {
    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current);
      safetyTimerRef.current = null;
    }
    readyArtworkIdRef.current = null;
    setActive(null);
  }, []);

  const notifyCanvasReady = useCallback((artworkId: string) => {
    readyArtworkIdRef.current = artworkId;
  }, []);

  const startCanvasTransition = useCallback(
    (options: CanvasTransitionOptions) => {
      const targetHref = `/arts/${options.artworkId}`;

      if (typeof window === "undefined") {
        router.push(targetHref);
        return;
      }

      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReduced || activeRef.current) {
        router.push(targetHref);
        return;
      }

      if (getSoundEnabled()) {
        playPickChime(true);
      }

      readyArtworkIdRef.current = null;
      const thumbSnapshot = captureThumbnailPixels(options.sourceCanvas);

      const transitionState: ActiveTransition = {
        artworkId: options.artworkId,
        bgColor: options.bgColor ?? "#FFFDF9",
        previewPixels: options.previewPixels ?? [],
        thumbSnapshot,
        startedAt: performance.now(),
      };

      setActive(transitionState);

      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
      }
      safetyTimerRef.current = window.setTimeout(() => {
        cleanupTransition();
      }, 6000);

      // Navigate after the first paint tick so center pixelation starts visibly immediately
      requestAnimationFrame(() => {
        router.push(targetHref);
      });
    },
    [cleanupTransition, router]
  );

  // Cancel cleanly on browser back/forward or unexpected redirect away from /arts
  useEffect(() => {
    const onPopState = () => cleanupTransition();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [cleanupTransition]);

  useEffect(() => {
    if (!active) return;
    if (
      pathname &&
      pathname !== "/arts" &&
      pathname !== `/arts/${active.artworkId}`
    ) {
      cleanupTransition();
    }
  }, [active, cleanupTransition, pathname]);

  // Run the 3-stage center pixelation -> 180deg upside-down flip -> center un-pixelate reveal
  useEffect(() => {
    if (!active) return;

    const frontCanvas = frontCanvasRef.current;
    const backCanvas = backCanvasRef.current;
    const sheetEl = sheetRef.current;
    const backdropEl = stageBackdropRef.current;
    if (!frontCanvas || !backCanvas || !sheetEl || !backdropEl) return;

    const fCtx = frontCanvas.getContext("2d");
    const bCtx = backCanvas.getContext("2d");
    if (!fCtx || !bCtx) return;

    const palette = readThemePalette();
    const darkPaper = isDarkHexColor(active.bgColor);
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    for (const [c, ctx] of [
      [frontCanvas, fCtx],
      [backCanvas, bCtx],
    ] as const) {
      c.width = Math.max(1, Math.floor(width * dpr));
      c.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const tile = width < 640 ? 22 : 28;
    const cols = Math.ceil(width / tile);
    const rows = Math.ceil(height / tile);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const maxDist = Math.hypot(cx, cy);

    // Precompute deterministic per-tile mosaic metadata anchored radially to center
    const tiles: Array<{
      x: number;
      y: number;
      distNorm: number;
      jitter: number;
      color: string;
    }> = [];

    const mosaicColors = [
      palette.paper,
      palette.subtle,
      palette.canvas,
      palette.accentWarm,
      palette.accentSage,
      active.bgColor,
    ];

    const thumb = active.thumbSnapshot;
    const centerCardRadius = Math.min(width, height) * 0.24;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = c * tile;
        const py = r * tile;
        const tcx = px + tile * 0.5;
        const tcy = py + tile * 0.5;
        const dist = Math.hypot(tcx - cx, tcy - cy);
        const distNorm = Math.min(1, dist / maxDist);

        // Deterministic hash for organic mosaic sparkle without random flicker
        const hash = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453);
        const frac = hash - Math.floor(hash);

        let color: string;
        if (
          thumb &&
          Math.abs(tcx - cx) < centerCardRadius &&
          Math.abs(tcy - cy) < centerCardRadius
        ) {
          const u = (tcx - (cx - centerCardRadius)) / (centerCardRadius * 2);
          const v = (tcy - (cy - centerCardRadius)) / (centerCardRadius * 2);
          const tx = Math.min(thumb.width - 1, Math.max(0, Math.floor(u * thumb.width)));
          const ty = Math.min(thumb.height - 1, Math.max(0, Math.floor(v * thumb.height)));
          const idx = (ty * thumb.width + tx) * 4;
          const cr = thumb.data[idx];
          const cg = thumb.data[idx + 1];
          const cb = thumb.data[idx + 2];
          color = `rgb(${cr}, ${cg}, ${cb})`;
        } else {
          const pick =
            frac < 0.42
              ? 0
              : frac < 0.72
                ? 1
                : frac < 0.86
                  ? 2
                  : frac < 0.93
                    ? 3
                    : frac < 0.98
                      ? 4
                      : 5;
          color = mosaicColors[pick];
        }

        tiles.push({
          x: px,
          y: py,
          distNorm,
          jitter: frac * 0.14,
          color,
        });
      }
    }

    // Paint the static reverse face (drawing sheet grid + centered artwork pixels) onto offscreen canvas
    const backMaster = document.createElement("canvas");
    backMaster.width = Math.max(1, Math.floor(width));
    backMaster.height = Math.max(1, Math.floor(height));
    const mCtx = backMaster.getContext("2d");

    if (mCtx) {
      mCtx.fillStyle = active.bgColor;
      mCtx.fillRect(0, 0, width, height);

      const gridZoom = 20;
      const originX = Math.round(cx - gridZoom * 0.5);
      const originY = Math.round(cy - gridZoom * 0.5);
      mCtx.strokeStyle = darkPaper
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(43, 40, 36, 0.075)";
      mCtx.lineWidth = 1;
      mCtx.beginPath();
      for (let gx = originX % gridZoom; gx < width; gx += gridZoom) {
        mCtx.moveTo(gx, 0);
        mCtx.lineTo(gx, height);
      }
      for (let gy = originY % gridZoom; gy < height; gy += gridZoom) {
        mCtx.moveTo(0, gy);
        mCtx.lineTo(width, gy);
      }
      mCtx.stroke();

      if (thumb) {
        const stampSize = Math.min(width, height) * 0.28;
        const thumbCanvas = document.createElement("canvas");
        thumbCanvas.width = thumb.width;
        thumbCanvas.height = thumb.height;
        const tCtx = thumbCanvas.getContext("2d");
        if (tCtx) {
          tCtx.putImageData(thumb, 0, 0);
          mCtx.save();
          mCtx.imageSmoothingEnabled = false;
          mCtx.globalAlpha = 0.88;
          mCtx.drawImage(
            thumbCanvas,
            cx - stampSize * 0.5,
            cy - stampSize * 0.5,
            stampSize,
            stampSize
          );
          mCtx.restore();
        }
      }

      bCtx.drawImage(backMaster, 0, 0, width, height);
    }

    const PIXELATE_MS = 310;
    const FLIP_MS = 460;
    const REVEAL_MS = 260;

    let frontSealed = false;
    let revealStartedAt: number | null = null;
    let rafId = 0;

    const frame = (now: number) => {
      const elapsed = now - active.startedAt;

      // Stage 1 (0 .. PIXELATE_MS): center of screen pixelates outward
      if (elapsed <= PIXELATE_MS) {
        const p = Math.min(1, elapsed / PIXELATE_MS);
        const eased = 1 - Math.pow(1 - p, 2.2);

        backdropEl.style.backgroundColor = "transparent";
        sheetEl.style.transform = `scale(${1 - eased * 0.04}) rotateX(0deg)`;

        fCtx.clearRect(0, 0, width, height);
        // Gentle center vignette pull
        const aura = fCtx.createRadialGradient(
          cx,
          cy,
          tile * 0.5,
          cx,
          cy,
          Math.max(width, height) * 0.72
        );
        aura.addColorStop(0, `rgba(0,0,0,${(eased * 0.14).toFixed(3)})`);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        fCtx.fillStyle = aura;
        fCtx.fillRect(0, 0, width, height);

        const wave = eased * 1.18;
        for (const t of tiles) {
          const threshold = t.distNorm + t.jitter;
          if (wave < threshold) continue;
          const local = Math.min(1, (wave - threshold) / 0.24);
          const sz = Math.ceil(tile * (0.45 + 0.55 * local));
          const offset = (tile - sz) * 0.5;
          fCtx.save();
          fCtx.globalAlpha = Math.min(1, 0.35 + local * 0.65);
          fCtx.fillStyle = t.color;
          fCtx.fillRect(t.x + offset, t.y + offset, sz, sz);
          if (local > 0.25 && local < 0.9) {
            fCtx.strokeStyle = darkPaper
              ? "rgba(255,255,255,0.16)"
              : "rgba(43,40,36,0.12)";
            fCtx.lineWidth = 1;
            fCtx.strokeRect(
              t.x + offset + 0.5,
              t.y + offset + 0.5,
              Math.max(1, sz - 1),
              Math.max(1, sz - 1)
            );
          }
          fCtx.restore();
        }

        rafId = requestAnimationFrame(frame);
        return;
      }

      // Ensure front canvas is sealed as a solid mosaic once before 3D rotation
      if (elapsed <= PIXELATE_MS + FLIP_MS) {
        const flipRaw = Math.min(1, (elapsed - PIXELATE_MS) / FLIP_MS);
        const flipT =
          flipRaw < 0.5
            ? 4 * flipRaw * flipRaw * flipRaw
            : 1 - Math.pow(-2 * flipRaw + 2, 3) / 2;

        if (!frontSealed) {
          frontSealed = true;
          fCtx.fillStyle = palette.canvas;
          fCtx.fillRect(0, 0, width, height);
          for (const t of tiles) {
            fCtx.fillStyle = t.color;
            fCtx.fillRect(t.x, t.y, tile, tile);
            fCtx.strokeStyle = darkPaper
              ? "rgba(255,255,255,0.08)"
              : "rgba(43,40,36,0.06)";
            fCtx.lineWidth = 1;
            fCtx.strokeRect(t.x + 0.5, t.y + 0.5, tile - 1, tile - 1);
          }
          backdropEl.style.backgroundColor = palette.canvas;
        }

        const arcShrink = 1 - Math.sin(flipT * Math.PI) * 0.14;
        const deg = flipT * 180;
        sheetEl.style.transform = `scale(${arcShrink.toFixed(4)}) rotateX(${deg.toFixed(2)}deg)`;
        sheetEl.style.boxShadow =
          flipRaw > 0.1 && flipRaw < 0.9
            ? "0 28px 80px -20px rgba(0, 0, 0, 0.35)"
            : "none";

        rafId = requestAnimationFrame(frame);
        return;
      }

      // Hold gently at full 180deg flipped paper state until PixelCanvasStudio mounts
      sheetEl.style.transform = "scale(1) rotateX(180deg)";
      sheetEl.style.boxShadow = "none";

      if (revealStartedAt === null) {
        if (readyArtworkIdRef.current === active.artworkId) {
          revealStartedAt = now;
        } else {
          rafId = requestAnimationFrame(frame);
          return;
        }
      }

      // Stage 3: Center-out un-pixelate dissolve into live PixelCanvasStudio
      const revElapsed = now - revealStartedAt;
      const revT = Math.min(1, revElapsed / REVEAL_MS);
      const revEased = 1 - Math.pow(1 - revT, 2.2);

      backdropEl.style.backgroundColor = "transparent";

      bCtx.clearRect(0, 0, width, height);
      const clearWave = revEased * 1.18;
      for (const t of tiles) {
        const threshold = t.distNorm + t.jitter;
        if (clearWave >= threshold + 0.24) continue;
        const shrink =
          clearWave <= threshold
            ? 1
            : Math.max(0, 1 - (clearWave - threshold) / 0.24);
        const sz = Math.ceil(tile * shrink);
        if (sz <= 0) continue;
        const offset = (tile - sz) * 0.5;
        bCtx.save();
        bCtx.globalAlpha = shrink * (1 - revEased * 0.2);
        if (mCtx) {
          bCtx.drawImage(
            backMaster,
            t.x,
            t.y,
            tile,
            tile,
            t.x + offset,
            t.y + offset,
            sz,
            sz
          );
        } else {
          bCtx.fillStyle = active.bgColor;
          bCtx.fillRect(t.x + offset, t.y + offset, sz, sz);
        }
        bCtx.restore();
      }

      if (revT < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        cleanupTransition();
      }
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [active, cleanupTransition]);

  return (
    <CanvasTransitionContext.Provider
      value={{ startCanvasTransition, notifyCanvasReady }}
    >
      {children}

      {active && (
        <div
          ref={stageBackdropRef}
          aria-hidden="true"
          className="fixed inset-0 z-[80] overflow-hidden"
          style={{
            perspective: "1400px",
            perspectiveOrigin: "50% 50%",
          }}
        >
          <div
            ref={sheetRef}
            className="relative h-full w-full will-change-transform"
            style={{
              transformStyle: "preserve-3d",
              transformOrigin: "50% 50%",
            }}
          >
            {/* Front face: radial center-out pixelation */}
            <canvas
              ref={frontCanvasRef}
              className="absolute inset-0 h-full w-full"
              style={{ backfaceVisibility: "hidden" }}
            />

            {/* Back face (revealed when flipped 180deg upside down): crisp paper sheet */}
            <canvas
              ref={backCanvasRef}
              className="absolute inset-0 h-full w-full"
              style={{
                backfaceVisibility: "hidden",
                transform: "rotateX(180deg)",
              }}
            />
          </div>
        </div>
      )}
    </CanvasTransitionContext.Provider>
  );
}

export function useCanvasTransition() {
  return useContext(CanvasTransitionContext);
}
