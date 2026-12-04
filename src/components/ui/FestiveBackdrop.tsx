"use client";

import { useEffect, useRef } from "react";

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
}

const FAIRY_BULBS = [
  { cx: 55, cy: 14, color: "#F6D27A", delay: "0s" },
  { cx: 135, cy: 24, color: "#E26456", delay: "0.4s" },
  { cx: 215, cy: 15, color: "#68B98C", delay: "0.9s" },
  { cx: 295, cy: 23, color: "#8AD1E2", delay: "1.3s" },
  { cx: 375, cy: 14, color: "#F6D27A", delay: "0.6s" },
  { cx: 455, cy: 24, color: "#E26456", delay: "1.5s" },
  { cx: 535, cy: 15, color: "#68B98C", delay: "0.2s" },
  { cx: 615, cy: 23, color: "#F6D27A", delay: "1.1s" },
  { cx: 695, cy: 14, color: "#8AD1E2", delay: "0.7s" },
  { cx: 775, cy: 24, color: "#E26456", delay: "1.7s" },
  { cx: 855, cy: 15, color: "#68B98C", delay: "0.3s" },
  { cx: 935, cy: 23, color: "#F6D27A", delay: "1.2s" },
  { cx: 1015, cy: 14, color: "#E26456", delay: "0.8s" },
  { cx: 1095, cy: 24, color: "#8AD1E2", delay: "1.4s" },
  { cx: 1165, cy: 15, color: "#F6D27A", delay: "0.5s" },
];

const PINE_TREES = [
  { x: 48, scale: 0.9, tall: true },
  { x: 96, scale: 0.65, tall: false },
  { x: 148, scale: 1.05, tall: true },
  { x: 246, scale: 0.72, tall: false },
  { x: 318, scale: 0.95, tall: true },
  { x: 410, scale: 0.62, tall: false },
  { x: 990, scale: 0.68, tall: false },
  { x: 1068, scale: 1.0, tall: true },
  { x: 1138, scale: 0.76, tall: false },
  { x: 1264, scale: 0.92, tall: true },
  { x: 1326, scale: 0.66, tall: false },
  { x: 1388, scale: 1.08, tall: true },
];

function createFlake(width: number, height: number, randomY: boolean): Snowflake {
  const roll = Math.random();
  const layer: 0 | 1 | 2 = roll < 0.45 ? 0 : roll < 0.85 ? 1 : 2;
  const gold = layer === 2 && Math.random() < 0.2;

  const r =
    layer === 0
      ? 0.8 + Math.random() * 0.8
      : layer === 1
        ? 1.5 + Math.random() * 1.2
        : 2.6 + Math.random() * 1.7;

  const vy =
    layer === 0
      ? 14 + Math.random() * 12
      : layer === 1
        ? 24 + Math.random() * 16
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
          : 0.52 + Math.random() * 0.28,
    layer,
    gold,
  };
}

export function FestiveBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let rafId: number | null = null;
    let lastTime = performance.now();

    function syncSize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(
        115,
        Math.max(38, Math.floor((width * height) / 13500))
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

    function drawFrame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReduced) {
          f.y += f.vy * dt;
          f.phase += dt * (0.65 + f.layer * 0.25);
          f.x += (f.vx + Math.sin(f.phase) * f.sway) * dt;

          if (f.y > height + 12) {
            flakes[i] = createFlake(width, height, false);
          } else if (f.x < -16) {
            f.x = width + 14;
          } else if (f.x > width + 16) {
            f.x = -14;
          }
        }

        if (f.layer === 2) {
          const glow = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 2.1);
          if (f.gold) {
            glow.addColorStop(0, `rgba(246, 214, 130, ${f.alpha})`);
            glow.addColorStop(1, "rgba(246, 214, 130, 0)");
          } else {
            glow.addColorStop(0, `rgba(242, 248, 255, ${f.alpha})`);
            glow.addColorStop(1, "rgba(242, 248, 255, 0)");
          }
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.1, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(240, 247, 255, ${f.alpha})`;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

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

    syncSize();
    drawFrame(performance.now());

    window.addEventListener("resize", syncSize);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.removeEventListener("resize", syncSize);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Drifting Aurora Borealis Ribbons */}
      <div
        className="animate-aurora absolute -left-[12%] -top-[18%] h-[58vh] w-[78vw] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(64, 168, 132, 0.24) 0%, rgba(105, 185, 202, 0.13) 48%, transparent 74%)",
        }}
      />
      <div
        className="animate-aurora-reverse absolute -right-[10%] top-[4%] h-[52vh] w-[68vw] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(236, 186, 108, 0.14) 0%, rgba(102, 174, 152, 0.16) 44%, transparent 72%)",
        }}
      />

      {/* Responsive Snowfall Engine */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Top Draped Fairy Lights */}
      <svg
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
        {FAIRY_BULBS.map((bulb) => (
          <g key={`${bulb.cx}-${bulb.cy}`}>
            <circle
              cx={bulb.cx}
              cy={bulb.cy + 4}
              r="11"
              fill={bulb.color}
              opacity="0.18"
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
        ))}
      </svg>

      {/* Bottom Snowy Evergreen Skyline & Cozy Cabin Horizon */}
      <svg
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

        {/* Snow-dusted pine trees */}
        {PINE_TREES.map((tree) => {
          const baseY = 152;
          const h = (tree.tall ? 68 : 50) * tree.scale;
          const w = 24 * tree.scale;
          return (
            <g key={`tree-${tree.x}`}>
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
                fill="rgba(226, 240, 248, 0.25)"
              />
            </g>
          );
        })}

        {/* Cozy left & right cottage silhouettes with warm glowing windows */}
        <g transform="translate(204, 118)">
          <rect x="0" y="10" width="28" height="20" rx="1.5" fill="#101F29" />
          <polygon points="-4,11 14,-2 32,11" fill="#172C38" />
          <polygon points="-3,10 14,-2 31,10 28,12 14,1 0,12" fill="rgba(235, 244, 250, 0.35)" />
          <rect x="19" y="-1" width="4" height="8" fill="#101F29" />
          <rect x="6" y="16" width="6" height="6" rx="1" fill="#F6D07C" opacity="0.92" />
          <rect x="16" y="16" width="6" height="6" rx="1" fill="#F2BA63" opacity="0.88" />
          <circle cx="14" cy="19" r="18" fill="#F6D07C" opacity="0.09" />
        </g>

        <g transform="translate(1196, 122)">
          <rect x="0" y="9" width="24" height="18" rx="1.5" fill="#101F29" />
          <polygon points="-3,10 12,-1 27,10" fill="#172C38" />
          <polygon points="-2,9 12,-1 26,9 23,11 12,1.5 1,11" fill="rgba(235, 244, 250, 0.35)" />
          <rect x="8" y="14" width="7" height="6" rx="1" fill="#F6D07C" opacity="0.9" />
          <circle cx="12" cy="17" r="15" fill="#F6D07C" opacity="0.08" />
        </g>

        {/* Soft rolling foreground snowdrift */}
        <path
          d="M0,150 Q280,136 580,150 T1160,146 T1440,152 L1440,165 L0,165 Z"
          fill="rgba(220, 236, 246, 0.14)"
        />
      </svg>
    </div>
  );
}
