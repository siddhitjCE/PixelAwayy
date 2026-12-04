"use client";

import { useEffect, useRef, useState } from "react";
import { getSoundEnabled, playPixelChime } from "@/lib/calmAudio";

interface Snowflake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  phase: number;
  sway: number;
  alpha: number;
  layer: 0 | 1 | 2;
  gold: boolean;
  pixelArt: boolean;
}

interface FallingMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface SnowLedge {
  left: number;
  right: number;
  top: number;
  bins: number[];
  binWidth: number;
  maxDepth: number;
}

const FAIRY_BULBS = [
  { id: "b0", cx: 55, cy: 14, color: "#F6D27A", delay: "0s" },
  { id: "b1", cx: 135, cy: 24, color: "#E26456", delay: "0.4s" },
  { id: "b2", cx: 215, cy: 15, color: "#68B98C", delay: "0.9s" },
  { id: "b3", cx: 295, cy: 23, color: "#8AD1E2", delay: "1.3s" },
  { id: "b4", cx: 375, cy: 14, color: "#F6D27A", delay: "0.6s" },
  { id: "b5", cx: 455, cy: 24, color: "#E26456", delay: "1.5s" },
  { id: "b6", cx: 535, cy: 15, color: "#68B98C", delay: "0.2s" },
  { id: "b7", cx: 615, cy: 23, color: "#F6D27A", delay: "1.1s" },
  { id: "b8", cx: 695, cy: 14, color: "#8AD1E2", delay: "0.7s" },
  { id: "b9", cx: 775, cy: 24, color: "#E26456", delay: "1.7s" },
  { id: "b10", cx: 855, cy: 15, color: "#68B98C", delay: "0.3s" },
  { id: "b11", cx: 935, cy: 23, color: "#F6D27A", delay: "1.2s" },
  { id: "b12", cx: 1015, cy: 14, color: "#E26456", delay: "0.8s" },
  { id: "b13", cx: 1095, cy: 24, color: "#8AD1E2", delay: "1.4s" },
  { id: "b14", cx: 1165, cy: 15, color: "#F6D27A", delay: "0.5s" },
];

const PINE_TREES = [
  { id: "t0", x: 48, scale: 0.9, tall: true },
  { id: "t1", x: 96, scale: 0.65, tall: false },
  { id: "t2", x: 148, scale: 1.05, tall: true },
  { id: "t3", x: 246, scale: 0.72, tall: false },
  { id: "t4", x: 318, scale: 0.95, tall: true },
  { id: "t5", x: 410, scale: 0.62, tall: false },
  { id: "t6", x: 990, scale: 0.68, tall: false },
  { id: "t7", x: 1068, scale: 1.0, tall: true },
  { id: "t8", x: 1138, scale: 0.76, tall: false },
  { id: "t9", x: 1264, scale: 0.92, tall: true },
  { id: "t10", x: 1326, scale: 0.66, tall: false },
  { id: "t11", x: 1388, scale: 1.08, tall: true },
];

// Tiny 4-point pixel stars glinting softly in upper winter sky
const PIXEL_STARS = [
  { xPct: 12, yPct: 14, delay: "0.3s" },
  { xPct: 27, yPct: 22, delay: "1.6s" },
  { xPct: 48, yPct: 10, delay: "2.4s" },
  { xPct: 68, yPct: 18, delay: "0.9s" },
  { xPct: 84, yPct: 12, delay: "2.1s" },
  { xPct: 93, yPct: 28, delay: "1.1s" },
];

// Two tiny pixel spirits building a 5-pixel glowing star tree together in the meadow
const PIXEL_TREE_STEPS = [
  { dx: 0, dy: 0, color: "#8D5B4C" },
  { dx: -4, dy: -4, color: "#5E9B78" },
  { dx: 0, dy: -4, color: "#68B98C" },
  { dx: 4, dy: -4, color: "#5E9B78" },
  { dx: 0, dy: -8, color: "#F6D27A" },
];

function rectsOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
  pad = 6
) {
  return (
    a.left - pad < b.right &&
    a.right + pad > b.left &&
    a.top - pad < b.bottom &&
    a.bottom + pad > b.top
  );
}

function createFlake(width: number, height: number, randomY: boolean): Snowflake {
  const roll = Math.random();
  const layer: 0 | 1 | 2 = roll < 0.44 ? 0 : roll < 0.84 ? 1 : 2;
  const gold = layer === 2 && Math.random() < 0.18;
  const pixelArt = layer === 2 && !gold && Math.random() < 0.14;

  const r =
    layer === 0
      ? 0.8 + Math.random() * 0.8
      : layer === 1
        ? 1.5 + Math.random() * 1.2
        : 2.6 + Math.random() * 1.6;

  const vy =
    layer === 0
      ? 14 + Math.random() * 12
      : layer === 1
        ? 25 + Math.random() * 16
        : 36 + Math.random() * 18;

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -8 - Math.random() * 24,
    r,
    vy,
    vx: -5 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
    sway: layer === 0 ? 6 : layer === 1 ? 14 : 20,
    alpha:
      layer === 0
        ? 0.28 + Math.random() * 0.22
        : layer === 1
          ? 0.45 + Math.random() * 0.25
          : 0.54 + Math.random() * 0.26,
    layer,
    gold,
    pixelArt,
  };
}

export function FestiveBackdrop() {
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topSvgRef = useRef<SVGSVGElement | null>(null);
  const bottomSvgRef = useRef<SVGSVGElement | null>(null);

  const [occludedIds, setOccludedIds] = useState<Set<string>>(new Set());
  const [treeStepCount, setTreeStepCount] = useState(1);
  const [hearthBoost, setHearthBoost] = useState(false);

  const ledgesRef = useRef<SnowLedge[]>([]);
  const foregroundMotesRef = useRef<FallingMote[]>([]);
  const smokeRef = useRef<SmokeWisp[]>([]);

  // Slowly progress the cooperative pixel-tree easter egg in the snowy clearing
  useEffect(() => {
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) {
      setTreeStepCount(PIXEL_TREE_STEPS.length);
      return;
    }

    const timer = window.setInterval(() => {
      setTreeStepCount((prev) =>
        prev >= PIXEL_TREE_STEPS.length ? 1 : prev + 1
      );
    }, 9000);
    return () => window.clearInterval(timer);
  }, []);

  // Measure UI text & cards to pop overlapping decorations out & collect snow ledges
  useEffect(() => {
    let rafId: number | null = null;

    function measureScene() {
      rafId = null;

      // 1. Collect readable text & interactive UI rects for decoration collision checks
      const uiRects: Array<{
        left: number;
        right: number;
        top: number;
        bottom: number;
      }> = [];

      const textSelectors =
        "h1, h2, h3, p, header a, header button, footer span, footer a, form, [role='dialog']";
      document.querySelectorAll<HTMLElement>(textSelectors).forEach((el) => {
        if (el.closest('[aria-hidden="true"]')) return;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          uiRects.push(rect);
        }
      });

      const nextOccluded = new Set<string>();
      const checkNodes = [
        ...(topSvgRef.current?.querySelectorAll<SVGGElement>("[data-deco-id]") ??
          []),
        ...(bottomSvgRef.current?.querySelectorAll<SVGGElement>(
          "[data-deco-id]"
        ) ?? []),
      ];

      for (const node of checkNodes) {
        const id = node.dataset.decoId;
        if (!id) continue;
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        for (const uiRect of uiRects) {
          if (rectsOverlap(rect, uiRect, 6)) {
            nextOccluded.add(id);
            break;
          }
        }
      }

      setOccludedIds((prev) => {
        if (
          prev.size === nextOccluded.size &&
          Array.from(prev).every((id) => nextOccluded.has(id))
        ) {
          return prev;
        }
        return nextOccluded;
      });

      // 2. Collect .paper-surface and [data-snow-ledge] boxes for gentle snow accumulation
      const nextLedges: SnowLedge[] = [];
      const prevLedges = ledgesRef.current;

      document
        .querySelectorAll<HTMLElement>(".paper-surface, [data-snow-ledge]")
        .forEach((el) => {
        if (el.tagName === "SPAN") return; // Skip tiny pill spans
        const rect = el.getBoundingClientRect();
        if (
          rect.width < 120 ||
          rect.height < 60 ||
          rect.top < 36 ||
          rect.top > window.innerHeight - 24
        ) {
          return;
        }

        const left = rect.left + 14;
        const right = rect.right - 14;
        const width = Math.max(24, right - left);
        const binWidth = 10;
        const binCount = Math.max(4, Math.floor(width / binWidth));

        // Preserve accumulated snow depth if ledge stayed roughly aligned
        const match = prevLedges.find(
          (l) =>
            Math.abs(l.left - left) < 12 &&
            Math.abs(l.right - right) < 12 &&
            l.bins.length === binCount
        );

        nextLedges.push({
          left,
          right,
          top: rect.top,
          bins: match ? [...match.bins] : new Array(binCount).fill(0),
          binWidth: width / binCount,
          maxDepth: 8.5,
        });
      });

      ledgesRef.current = nextLedges;
    }

    function scheduleMeasure() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(measureScene);
    }

    scheduleMeasure();

    const observer = new MutationObserver(scheduleMeasure);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "style"],
    });

    window.addEventListener("resize", scheduleMeasure);
    window.addEventListener("scroll", scheduleMeasure, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", scheduleMeasure);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  // Dual-layer Snowfall, Settling Caps, Gentle Cascades, Shooting Star & Sky Click Easter Egg
  useEffect(() => {
    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!backCanvas || !frontCanvas) return;
    const bCtx = backCanvas.getContext("2d");
    const fCtx = frontCanvas.getContext("2d");
    if (!bCtx || !fCtx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let shootingStar: ShootingStar | null = null;
    let nextStarCooldown = 8 + Math.random() * 12;
    let nextSmokeCooldown = 0.4;
    let rafId: number | null = null;
    let lastTime = performance.now();

    function syncSize() {
      if (!backCanvas || !frontCanvas || !bCtx || !fCtx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const [c, ctx] of [
        [backCanvas, bCtx],
        [frontCanvas, fCtx],
      ] as const) {
        c.width = Math.max(1, Math.floor(width * dpr));
        c.height = Math.max(1, Math.floor(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const targetCount = Math.min(
        115,
        Math.max(40, Math.floor((width * height) / 13000))
      );

      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () =>
          createFlake(width, height, true)
        );
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(width, height, true));
        }
      } else if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    }

    function triggerAvalanche(ledge: SnowLedge, centerIdx: number) {
      const start = Math.max(0, centerIdx - 3);
      const end = Math.min(ledge.bins.length - 1, centerIdx + 3);
      for (let idx = start; idx <= end; idx++) {
        const dropAmount = ledge.bins[idx] * 0.72;
        ledge.bins[idx] *= 0.22;

        if (dropAmount > 1.2) {
          const sx = ledge.left + (idx + 0.5) * ledge.binWidth;
          const dir = idx < ledge.bins.length / 2 ? -1 : 1;
          foregroundMotesRef.current.push({
            x: sx,
            y: ledge.top - 1,
            vx: dir * (12 + Math.random() * 22),
            vy: 18 + Math.random() * 24,
            r: 1.8 + Math.random() * 1.6,
            alpha: 0.75,
            life: 0,
            maxLife: 1.4 + Math.random() * 0.8,
            color: "242, 248, 255",
          });
        }
      }
    }

    function drawPixelFlake(
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      size: number,
      alpha: number
    ) {
      ctx.fillStyle = `rgba(240, 248, 255, ${alpha})`;
      const s = Math.max(1.5, Math.round(size * 0.55));
      ctx.fillRect(Math.round(x - s * 0.5), Math.round(y - s * 2), s, s * 4);
      ctx.fillRect(Math.round(x - s * 2), Math.round(y - s * 0.5), s * 4, s);
    }

    function drawFrame(now: number) {
      if (!bCtx || !fCtx) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      bCtx.clearRect(0, 0, width, height);
      fCtx.clearRect(0, 0, width, height);

      // 1. Occasional quiet shooting star in the upper winter sky
      if (!prefersReduced) {
        if (!shootingStar) {
          nextStarCooldown -= dt;
          if (nextStarCooldown <= 0) {
            shootingStar = {
              x: width * (0.15 + Math.random() * 0.5),
              y: height * (0.06 + Math.random() * 0.16),
              vx: 290 + Math.random() * 110,
              vy: 75 + Math.random() * 45,
              life: 0,
              maxLife: 1.25,
            };
            nextStarCooldown = 16 + Math.random() * 14;
          }
        } else {
          shootingStar.life += dt;
          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;

          const p = shootingStar.life / shootingStar.maxLife;
          if (p >= 1) {
            shootingStar = null;
          } else {
            const alpha = Math.sin(p * Math.PI) * 0.75;
            const tailX = shootingStar.x - shootingStar.vx * 0.14;
            const tailY = shootingStar.y - shootingStar.vy * 0.14;
            const grad = bCtx.createLinearGradient(
              tailX,
              tailY,
              shootingStar.x,
              shootingStar.y
            );
            grad.addColorStop(0, "rgba(255, 246, 214, 0)");
            grad.addColorStop(1, `rgba(255, 246, 214, ${alpha})`);
            bCtx.strokeStyle = grad;
            bCtx.lineWidth = 1.6;
            bCtx.beginPath();
            bCtx.moveTo(tailX, tailY);
            bCtx.lineTo(shootingStar.x, shootingStar.y);
            bCtx.stroke();
          }
        }

        // 2. Cozy chimney smoke wisps from the left cottage
        nextSmokeCooldown -= dt;
        if (nextSmokeCooldown <= 0) {
          nextSmokeCooldown = 0.9 + Math.random() * 0.6;
          const svgEl = bottomSvgRef.current;
          if (svgEl) {
            const rect = svgEl.getBoundingClientRect();
            const scaleX = rect.width / 1440;
            const scaleY = rect.height / 165;
            smokeRef.current.push({
              x: rect.left + 225 * scaleX,
              y: rect.top + 115 * scaleY,
              vx: 6 + Math.random() * 6,
              vy: -14 - Math.random() * 6,
              r: 3 + Math.random() * 2,
              alpha: 0.22,
              life: 0,
              maxLife: 3.4,
            });
          }
        }

        smokeRef.current = smokeRef.current.filter((wisp) => {
          wisp.life += dt;
          if (wisp.life >= wisp.maxLife) return false;
          wisp.x += (wisp.vx + Math.sin(wisp.life * 2) * 3) * dt;
          wisp.y += wisp.vy * dt;
          wisp.r += dt * 2.2;
          const fade = 1 - wisp.life / wisp.maxLife;
          bCtx.fillStyle = `rgba(220, 236, 244, ${wisp.alpha * fade})`;
          bCtx.beginPath();
          bCtx.arc(wisp.x, wisp.y, wisp.r, 0, Math.PI * 2);
          bCtx.fill();
          return true;
        });
      }

      // 3. Snowflakes & gentle settling on .paper-surface top ledges
      const ledges = ledgesRef.current;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReduced) {
          const prevY = f.y;
          f.y += f.vy * dt;
          f.phase += dt * (0.65 + f.layer * 0.25);
          f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;

          // Check gentle settling onto top ledge of any .paper-surface card
          if (f.layer >= 1 && !f.gold && ledges.length > 0) {
            let landed = false;
            for (const ledge of ledges) {
              if (
                prevY <= ledge.top + 2 &&
                f.y >= ledge.top - 1 &&
                f.x >= ledge.left &&
                f.x <= ledge.right
              ) {
                const binIdx = Math.min(
                  ledge.bins.length - 1,
                  Math.max(
                    0,
                    Math.floor((f.x - ledge.left) / ledge.binWidth)
                  )
                );
                const add = f.layer === 2 ? 0.65 : 0.42;
                ledge.bins[binIdx] = Math.min(
                  ledge.maxDepth + 1,
                  ledge.bins[binIdx] + add
                );
                if (binIdx > 0) {
                  ledge.bins[binIdx - 1] = Math.min(
                    ledge.maxDepth,
                    ledge.bins[binIdx - 1] + add * 0.45
                  );
                }
                if (binIdx < ledge.bins.length - 1) {
                  ledge.bins[binIdx + 1] = Math.min(
                    ledge.maxDepth,
                    ledge.bins[binIdx + 1] + add * 0.45
                  );
                }

                if (ledge.bins[binIdx] >= ledge.maxDepth) {
                  triggerAvalanche(ledge, binIdx);
                }
                landed = true;
                break;
              }
            }
            if (landed) {
              flakes[i] = createFlake(width, height, false);
              continue;
            }
          }

          if (f.y > height + 12) {
            flakes[i] = createFlake(width, height, false);
          } else if (f.x < -16) {
            f.x = width + 14;
          } else if (f.x > width + 16) {
            f.x = -14;
          }
        }

        if (f.pixelArt) {
          drawPixelFlake(bCtx, f.x, f.y, f.r, f.alpha);
        } else if (f.layer === 2) {
          const glow = bCtx.createRadialGradient(
            f.x,
            f.y,
            0,
            f.x,
            f.y,
            f.r * 2.1
          );
          if (f.gold) {
            glow.addColorStop(0, `rgba(246, 214, 130, ${f.alpha})`);
            glow.addColorStop(1, "rgba(246, 214, 130, 0)");
          } else {
            glow.addColorStop(0, `rgba(242, 248, 255, ${f.alpha})`);
            glow.addColorStop(1, "rgba(242, 248, 255, 0)");
          }
          bCtx.fillStyle = glow;
          bCtx.beginPath();
          bCtx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
          bCtx.fill();
        } else {
          bCtx.fillStyle = `rgba(240, 247, 255, ${f.alpha})`;
          bCtx.beginPath();
          bCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          bCtx.fill();
        }
      }

      // 4. Draw soft snow caps resting on .paper-surface rims (front layer)
      for (const ledge of ledges) {
        const hasSnow = ledge.bins.some((d) => d > 0.35);
        if (!hasSnow) continue;

        fCtx.save();
        fCtx.beginPath();
        fCtx.moveTo(ledge.left, ledge.top + 1);
        for (let b = 0; b < ledge.bins.length; b++) {
          const cx = ledge.left + (b + 0.5) * ledge.binWidth;
          const cy = ledge.top + 1 - ledge.bins[b];
          fCtx.lineTo(cx, cy);
        }
        fCtx.lineTo(ledge.right, ledge.top + 1);
        fCtx.closePath();

        const capGrad = fCtx.createLinearGradient(
          0,
          ledge.top - ledge.maxDepth,
          0,
          ledge.top + 2
        );
        capGrad.addColorStop(0, "rgba(246, 251, 255, 0.9)");
        capGrad.addColorStop(1, "rgba(216, 234, 246, 0.45)");
        fCtx.fillStyle = capGrad;
        fCtx.fill();
        fCtx.restore();
      }

      // 5. Cascade snow puffs & sky-click sparkle motes
      foregroundMotesRef.current = foregroundMotesRef.current.filter((m) => {
        m.life += dt;
        if (m.life >= m.maxLife) return false;
        m.vy += 42 * dt; // soft gravity
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const fade = 1 - m.life / m.maxLife;
        fCtx.fillStyle = `rgba(${m.color}, ${m.alpha * fade})`;
        fCtx.beginPath();
        fCtx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        fCtx.fill();
        return true;
      });

      if (!prefersReduced && !document.hidden) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        rafId = null;
      }
    }

    function startLoop() {
      if (rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(drawFrame);
    }

    function onVisibilityChange() {
      if (document.hidden) {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (!prefersReduced) {
        startLoop();
      }
    }

    // Easter egg: gently tapping open night sky releases a tiny starlight puff;
    // tapping near a winter cabin warms its hearth glow!
    function onPointerDown(e: PointerEvent) {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (
        target.closest(
          "button, a, input, label, select, textarea, canvas, [role='dialog'], .paper-surface"
        )
      ) {
        return;
      }

      // Check if user tapped near either horizon cabin
      const svgRect = bottomSvgRef.current?.getBoundingClientRect();
      if (svgRect && e.clientY >= svgRect.top - 10) {
        setHearthBoost(true);
        window.setTimeout(() => setHearthBoost(false), 2400);
      }

      if (getSoundEnabled()) {
        playPixelChime(Math.round(e.clientX / 40), Math.round(e.clientY / 40), true);
      }

      for (let i = 0; i < 7; i++) {
        const angle = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const speed = 18 + Math.random() * 26;
        foregroundMotesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 18,
          r: 1.5 + Math.random() * 1.4,
          alpha: 0.85,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5,
          color: i % 2 === 0 ? "246, 214, 130" : "240, 248, 255",
        });
      }
    }

    syncSize();
    drawFrame(performance.now());

    window.addEventListener("resize", syncSize);
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("resize", syncSize);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        {/* Drifting Aurora Borealis Ribbons */}
        <div
          className="animate-aurora absolute -left-[12%] -top-[18%] h-[58vh] w-[78vw] rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(64, 168, 132, 0.25) 0%, rgba(105, 185, 202, 0.14) 48%, transparent 74%)",
          }}
        />
        <div
          className="animate-aurora-reverse absolute -right-[10%] top-[4%] h-[52vh] w-[68vw] rounded-full blur-3xl"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(236, 186, 108, 0.15) 0%, rgba(102, 174, 152, 0.16) 44%, transparent 72%)",
          }}
        />

        {/* Twinkling 4-point pixel stars */}
        {PIXEL_STARS.map((star, idx) => (
          <span
            key={`pstar-${idx}`}
            className="animate-twinkle absolute h-1.5 w-1.5 rotate-45 rounded-[1px] bg-[#FFF4D4]/75"
            style={{
              left: `${star.xPct}%`,
              top: `${star.yPct}%`,
              animationDelay: star.delay,
              boxShadow: "0 0 8px rgba(255, 240, 200, 0.45)",
            }}
          />
        ))}

        {/* Deep Snowfall & Shooting Star Canvas */}
        <canvas ref={backCanvasRef} className="absolute inset-0 h-full w-full" />

        {/* Top Draped Fairy Lights (individual bulbs pop out when UI overlaps) */}
        <svg
          ref={topSvgRef}
          viewBox="0 0 1200 42"
          preserveAspectRatio="xMidYMin slice"
          className="absolute inset-x-0 top-0 h-8 w-full sm:h-10"
        >
          <path
            d="M-10,4 Q65,24 135,20 T295,19 T455,20 T615,19 T775,20 T935,19 T1095,20 T1210,6"
            fill="none"
            stroke="rgba(26, 46, 54, 0.78)"
            strokeWidth="2"
          />
          {FAIRY_BULBS.map((bulb) => {
            const hidden = occludedIds.has(bulb.id);
            return (
              <g key={bulb.id} data-deco-id={bulb.id}>
                <g
                  className={`festive-deco ${hidden ? "festive-deco-out-top" : ""}`}
                  style={{ transformOrigin: `${bulb.cx}px ${bulb.cy}px` }}
                >
                  <circle
                    cx={bulb.cx}
                    cy={bulb.cy + 4}
                    r="12"
                    fill={bulb.color}
                    opacity="0.2"
                    className="animate-twinkle"
                    style={{
                      animationDelay: bulb.delay,
                      transformOrigin: `${bulb.cx}px ${bulb.cy + 4}px`,
                    }}
                  />
                  <rect
                    x={bulb.cx - 2}
                    y={bulb.cy - 2}
                    width="4"
                    height="4"
                    rx="1"
                    fill="#233742"
                  />
                  <circle
                    cx={bulb.cx}
                    cy={bulb.cy + 4}
                    r="3.6"
                    fill={bulb.color}
                    className="animate-twinkle"
                    style={{
                      animationDelay: bulb.delay,
                      transformOrigin: `${bulb.cx}px ${bulb.cy + 4}px`,
                    }}
                  />
                </g>
              </g>
            );
          })}
        </svg>

        {/* Bottom Snowy Evergreen Skyline, Cottages & Cooperative Pixel Tree */}
        <svg
          ref={bottomSvgRef}
          viewBox="0 0 1440 165"
          preserveAspectRatio="xMidYMax slice"
          className="absolute inset-x-0 bottom-0 h-24 w-full sm:h-32 md:h-36"
        >
          {/* Distant snow hills */}
          <path
            d="M0,124 Q240,86 500,118 T980,108 T1440,122 L1440,165 L0,165 Z"
            fill="rgba(22, 42, 54, 0.85)"
          />
          <path
            d="M0,136 Q320,108 660,134 T1220,124 L1440,136 L1440,165 L0,165 Z"
            fill="rgba(16, 32, 43, 0.94)"
          />

          {/* Snow-dusted pine trees (each pops smoothly out if text overlaps) */}
          {PINE_TREES.map((tree) => {
            const baseY = 152;
            const h = (tree.tall ? 68 : 50) * tree.scale;
            const w = 24 * tree.scale;
            const hidden = occludedIds.has(tree.id);
            return (
              <g key={tree.id} data-deco-id={tree.id}>
                <g
                  className={`festive-deco ${hidden ? "festive-deco-out-bottom" : ""}`}
                  style={{ transformOrigin: `${tree.x}px ${baseY}px` }}
                >
                  <polygon
                    points={`${tree.x},${baseY - h} ${tree.x - w},${baseY} ${tree.x + w},${baseY}`}
                    fill="#0E202B"
                  />
                  <polygon
                    points={`${tree.x},${baseY - h} ${tree.x - w * 0.65},${baseY - h * 0.45} ${tree.x + w * 0.65},${baseY - h * 0.45}`}
                    fill="#142C39"
                  />
                  <polygon
                    points={`${tree.x},${baseY - h} ${tree.x - w * 0.36},${baseY - h * 0.72} ${tree.x + w * 0.36},${baseY - h * 0.72}`}
                    fill="rgba(226, 240, 248, 0.28)"
                  />
                </g>
              </g>
            );
          })}

          {/* Left Cozy Cottage with Hearth Glow */}
          <g data-deco-id="cabin-left" transform="translate(204, 118)">
            <g
              className={`festive-deco ${
                occludedIds.has("cabin-left") ? "festive-deco-out-bottom" : ""
              }`}
              style={{ transformOrigin: "14px 24px" }}
            >
              <rect x="0" y="10" width="28" height="20" rx="1.5" fill="#101F29" />
              <polygon points="-4,11 14,-2 32,11" fill="#172C38" />
              <polygon
                points="-3,10 14,-2 31,10 28,12 14,1 0,12"
                fill="rgba(235, 244, 250, 0.35)"
              />
              <rect x="19" y="-1" width="4" height="8" fill="#101F29" />
              <rect
                x="6"
                y="16"
                width="6"
                height="6"
                rx="1"
                fill="#F6D07C"
                className="animate-hearth"
              />
              <rect
                x="16"
                y="16"
                width="6"
                height="6"
                rx="1"
                fill="#F2BA63"
                className="animate-hearth"
              />
              <circle
                cx="14"
                cy="19"
                r={hearthBoost ? "28" : "20"}
                fill="#F6D07C"
                opacity={hearthBoost ? "0.2" : "0.1"}
              />
            </g>
          </g>

          {/* Easter egg: Two tiny scarfed pixel companions building a pixel star tree together */}
          <g data-deco-id="pixel-duo" transform="translate(692, 134)">
            <g
              className={`festive-deco ${
                occludedIds.has("pixel-duo") ? "festive-deco-out-bottom" : ""
              }`}
              style={{ transformOrigin: "14px 10px" }}
            >
              {/* Left companion (terracotta scarf) */}
              <rect x="0" y="7" width="4" height="5" rx="1" fill="#172A36" />
              <rect x="0" y="5" width="4" height="2" fill="#D97757" />
              <rect x="0.5" y="2" width="3" height="3" rx="1" fill="#F2EDE4" />

              {/* Shared miniature pixel tree grown step-by-step */}
              {PIXEL_TREE_STEPS.slice(0, treeStepCount).map((px, idx) => (
                <rect
                  key={`mini-tree-${idx}`}
                  x={12 + px.dx}
                  y={8 + px.dy}
                  width="3.6"
                  height="3.6"
                  rx="0.5"
                  fill={px.color}
                />
              ))}

              {/* Right companion (sage scarf) */}
              <rect x="24" y="7" width="4" height="5" rx="1" fill="#172A36" />
              <rect x="24" y="5" width="4" height="2" fill="#69A984" />
              <rect x="24.5" y="2" width="3" height="3" rx="1" fill="#F2EDE4" />
            </g>
          </g>

          {/* Center-Right Cozy Cottage */}
          <g data-deco-id="cabin-right" transform="translate(840, 122)">
            <g
              className={`festive-deco ${
                occludedIds.has("cabin-right") ? "festive-deco-out-bottom" : ""
              }`}
              style={{ transformOrigin: "12px 22px" }}
            >
              <rect x="0" y="9" width="24" height="18" rx="1.5" fill="#101F29" />
              <polygon points="-3,10 12,-1 27,10" fill="#172C38" />
              <polygon
                points="-2,9 12,-1 26,9 23,11 12,1.5 1,11"
                fill="rgba(235, 244, 250, 0.35)"
              />
              <rect
                x="8"
                y="14"
                width="7"
                height="6"
                rx="1"
                fill="#F6D07C"
                className="animate-hearth"
              />
              <circle
                cx="12"
                cy="17"
                r={hearthBoost ? "24" : "16"}
                fill="#F6D07C"
                opacity={hearthBoost ? "0.18" : "0.09"}
              />
            </g>
          </g>

          {/* Soft rolling foreground snowdrift */}
          <path
            d="M0,150 Q280,136 580,150 T1160,146 T1440,152 L1440,165 L0,165 Z"
            fill="rgba(220, 236, 246, 0.14)"
          />
        </svg>
      </div>

      {/* Front Snow Cap & Gentle Cascade Overlay Canvas */}
      <canvas
        ref={frontCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />
    </>
  );
}
