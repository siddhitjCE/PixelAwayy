"use client";

import { useEffect, useRef, useState } from "react";
import { getSoundEnabled, playPixelChime } from "@/lib/calmAudio";

interface FireflyMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  r: number;
  alpha: number;
  warm: boolean;
}

interface FloatingSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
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

interface WaterRipple {
  x: number;
  y: number;
  life: number;
  maxLife: number;
}

const TWILIGHT_STARS = [
  { xPct: 9, yPct: 7, delay: "0.2s" },
  { xPct: 21, yPct: 12, delay: "1.4s" },
  { xPct: 37, yPct: 6, delay: "2.3s" },
  { xPct: 58, yPct: 9, delay: "0.8s" },
  { xPct: 74, yPct: 5, delay: "1.9s" },
  { xPct: 89, yPct: 11, delay: "1.1s" },
];

function rectsOverlap(
  a: { left: number; right: number; top: number; bottom: number },
  b: { left: number; right: number; top: number; bottom: number },
  pad = 8
) {
  return (
    a.left - pad < b.right &&
    a.right + pad > b.left &&
    a.top - pad < b.bottom &&
    a.bottom + pad > b.top
  );
}

function createFirefly(width: number, height: number): FireflyMote {
  return {
    x: Math.random() * width,
    y: height * (0.14 + Math.random() * 0.78),
    vx: -7 + Math.random() * 14,
    vy: -4 + Math.random() * 8,
    phase: Math.random() * Math.PI * 2,
    r: 1.2 + Math.random() * 1.4,
    alpha: 0.28 + Math.random() * 0.36,
    warm: Math.random() < 0.72,
  };
}

export function LakesideBackdrop() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bottomSvgRef = useRef<SVGSVGElement | null>(null);

  const [videoReady, setVideoReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [occludedIds, setOccludedIds] = useState<Set<string>>(new Set());
  const [hearthBoost, setHearthBoost] = useState(false);

  const smokeRef = useRef<SmokeWisp[]>([]);
  const sparksRef = useRef<FloatingSpark[]>([]);
  const ripplesRef = useRef<WaterRipple[]>([]);

  // Honor prefers-reduced-motion and pause background video while tab is hidden
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      const reduced = mq.matches;
      setReducedMotion(reduced);
      const vid = videoRef.current;
      if (!vid) return;
      if (reduced || document.hidden) {
        vid.pause();
      } else {
        if (vid.readyState >= 2) {
          setVideoReady(true);
        }
        vid.play().catch(() => {});
      }
    };

    syncMotion();
    mq.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);
    return () => {
      mq.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
    };
  }, []);

  // Collision observer so cabin/hearth/shoreline accents smoothly pop out if UI text overlaps
  useEffect(() => {
    let rafId: number | null = null;

    function measureScene() {
      rafId = null;
      const uiRects: Array<{
        left: number;
        right: number;
        top: number;
        bottom: number;
      }> = [];

      const textSelectors =
        "h1, h2, h3, p, header a, header button, footer span, footer a, form, [role='dialog'], .paper-surface";
      document.querySelectorAll<HTMLElement>(textSelectors).forEach((el) => {
        if (el.closest('[aria-hidden="true"]')) return;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          uiRects.push(rect);
        }
      });

      const nextOccluded = new Set<string>();
      const nodes =
        bottomSvgRef.current?.querySelectorAll<SVGGElement>("[data-deco-id]") ??
        [];

      nodes.forEach((node) => {
        const id = node.dataset.decoId;
        if (!id) return;
        const rect = node.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        for (const uiRect of uiRects) {
          if (rectsOverlap(rect, uiRect, 8)) {
            nextOccluded.add(id);
            break;
          }
        }
      });

      setOccludedIds((prev) => {
        if (
          prev.size === nextOccluded.size &&
          Array.from(prev).every((id) => nextOccluded.has(id))
        ) {
          return prev;
        }
        return nextOccluded;
      });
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

  // Ambient chimney smoke, campfire embers, shimmering lake glints, fireflies & interactive ripples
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
    let fireflies: FireflyMote[] = [];
    let nextSmokeCooldown = 0.25;
    let nextEmberCooldown = 0.35;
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
        26,
        Math.max(12, Math.floor((width * height) / 68000))
      );
      if (fireflies.length === 0) {
        fireflies = Array.from({ length: targetCount }, () =>
          createFirefly(width, height)
        );
      } else if (fireflies.length < targetCount) {
        while (fireflies.length < targetCount) {
          fireflies.push(createFirefly(width, height));
        }
      } else if (fireflies.length > targetCount) {
        fireflies = fireflies.slice(0, targetCount);
      }
    }

    function drawFrame(now: number) {
      if (!ctx) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // 1. Concentric interactive lake ripples from gentle clicks
      ripplesRef.current = ripplesRef.current.filter((rip) => {
        rip.life += dt;
        if (rip.life >= rip.maxLife) return false;
        const t = rip.life / rip.maxLife;
        const rx = 10 + t * 52;
        const ry = 4 + t * 18;
        ctx.save();
        ctx.strokeStyle = `rgba(252, 246, 232, ${((1 - t) * 0.48).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(rip.x, rip.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // 3. Chimney smoke wisps + rising campfire embers anchored to the SVG shore
      if (!prefersReduced) {
        const svgEl = bottomSvgRef.current;
        if (svgEl) {
          const rect = svgEl.getBoundingClientRect();
          const scaleX = rect.width / 1440;
          const scaleY = rect.height / 230;
          const cabinVisible = !svgEl
            .querySelector('[data-deco-id="lakeside-cabin"] .festive-deco')
            ?.classList.contains("festive-deco-out-bottom");
          const hearthVisible = !svgEl
            .querySelector('[data-deco-id="lakeside-hearth"] .festive-deco')
            ?.classList.contains("festive-deco-out-bottom");

          nextSmokeCooldown -= dt;
          if (cabinVisible && nextSmokeCooldown <= 0) {
            nextSmokeCooldown = 0.65 + Math.random() * 0.45;
            smokeRef.current.push({
              x: rect.left + 1140 * scaleX,
              y: rect.top + 10 * scaleY,
              vx: 7 + Math.random() * 7,
              vy: -16 - Math.random() * 7,
              r: 3.5 + Math.random() * 2.5,
              alpha: 0.34,
              life: 0,
              maxLife: 4.2,
            });
          }

          nextEmberCooldown -= dt;
          if (hearthVisible && nextEmberCooldown <= 0) {
            nextEmberCooldown = 0.45 + Math.random() * 0.55;
            sparksRef.current.push({
              x: rect.left + (994 + (Math.random() - 0.5) * 14) * scaleX,
              y: rect.top + 110 * scaleY,
              vx: -5 + Math.random() * 14,
              vy: -20 - Math.random() * 14,
              r: 1.4 + Math.random() * 1.1,
              alpha: 0.85,
              life: 0,
              maxLife: 1.8 + Math.random() * 0.8,
              color: Math.random() < 0.5 ? "246, 186, 94" : "224, 114, 72",
              gravity: -4,
            });
          }
        }

        smokeRef.current = smokeRef.current.filter((wisp) => {
          wisp.life += dt;
          if (wisp.life >= wisp.maxLife) return false;
          wisp.x += (wisp.vx + Math.sin(wisp.life * 1.8) * 4) * dt;
          wisp.y += wisp.vy * dt;
          wisp.r += dt * 3.1;
          const fade = 1 - wisp.life / wisp.maxLife;
          ctx.fillStyle = `rgba(248, 243, 232, ${(wisp.alpha * fade).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(wisp.x, wisp.y, wisp.r, 0, Math.PI * 2);
          ctx.fill();
          return true;
        });

        sparksRef.current = sparksRef.current.filter((s) => {
          s.life += dt;
          if (s.life >= s.maxLife) return false;
          s.vy += s.gravity * dt;
          s.x += (s.vx + Math.sin(s.life * 4) * 3) * dt;
          s.y += s.vy * dt;
          const fade = 1 - s.life / s.maxLife;
          ctx.fillStyle = `rgba(${s.color}, ${(s.alpha * fade).toFixed(3)})`;
          ctx.fillRect(Math.round(s.x), Math.round(s.y), Math.ceil(s.r), Math.ceil(s.r));
          return true;
        });
      }

      // 4. Slow drifting warm golden-hour dust & forest fireflies
      for (const fly of fireflies) {
        if (!prefersReduced) {
          fly.phase += dt * 1.3;
          fly.x += (fly.vx + Math.sin(fly.phase) * 5) * dt;
          fly.y += (fly.vy + Math.cos(fly.phase * 0.8) * 4) * dt;
          if (fly.x < -12) fly.x = width + 10;
          if (fly.x > width + 12) fly.x = -10;
          if (fly.y < height * 0.08) fly.y = height * 0.88;
          if (fly.y > height * 0.92) fly.y = height * 0.14;
        }
        const pulse = 0.55 + 0.45 * Math.sin(fly.phase * 1.4);
        const a = fly.alpha * pulse;
        ctx.fillStyle = fly.warm
          ? `rgba(246, 206, 122, ${a.toFixed(3)})`
          : `rgba(232, 244, 234, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(fly.x, fly.y, fly.r, 0, Math.PI * 2);
        ctx.fill();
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

    // Quiet Easter eggs:
    // - Tap lake water -> expanding ripple ring
    // - Tap shore / cabin area -> stokes campfire glow & warm ember burst
    // - Tap sky -> release golden firefly motes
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

      const svgRect = bottomSvgRef.current?.getBoundingClientRect();
      if (svgRect && e.clientY >= svgRect.top - 12 && e.clientX > width * 0.52) {
        setHearthBoost(true);
        window.setTimeout(() => setHearthBoost(false), 2600);
      }

      if (e.clientY >= height * 0.56) {
        ripplesRef.current.push({
          x: e.clientX,
          y: e.clientY,
          life: 0,
          maxLife: 1.6,
        });
      }

      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
        const speed = 16 + Math.random() * 20;
        sparksRef.current.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 16,
          r: 1.6 + Math.random() * 1.2,
          alpha: 0.82,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.4,
          color: i % 2 === 0 ? "244, 184, 96" : "206, 114, 73",
          gravity: 14,
        });
      }

      if (getSoundEnabled()) {
        playPixelChime(Math.round(e.clientX / 48), Math.round(e.clientY / 48), true);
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
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        background:
          "linear-gradient(180deg, #ECC987 0%, #ECE4CF 42%, #8FB9B0 100%)",
      }}
    >
      {/* Static instant still base + seamless looping animated lakeside video */}
      <div
        className="absolute inset-0 h-full w-full bg-cover bg-center opacity-90"
        style={{
          backgroundImage: "url('/themes/lakeside-backdrop.webp')",
          filter: "sepia(0.14) saturate(0.98) contrast(1.03)",
        }}
      />
      <video
        ref={videoRef}
        src="/themes/lakeside-backdrop.mp4"
        poster="/themes/lakeside-backdrop.webp"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        onCanPlay={() => setVideoReady(true)}
        className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
          videoReady && !reducedMotion ? "opacity-90" : "opacity-0"
        }`}
        style={{
          filter: "sepia(0.14) saturate(0.98) contrast(1.03)",
        }}
      />

      {/* Warm golden-ochre top sky tint fading into misty sage lake water */}
      <div
        className="absolute inset-0 mix-blend-multiply"
        style={{
          background:
            "linear-gradient(180deg, rgba(232, 182, 98, 0.56) 0%, rgba(240, 210, 148, 0.32) 30%, rgba(212, 226, 218, 0.08) 58%, rgba(68, 122, 106, 0.16) 100%)",
        }}
      />

      {/* Soft valley sunset bloom & gentle morning mist veil on left pine bank */}
      <div
        className="animate-aurora absolute left-[18%] top-[6%] h-[42vh] w-[62vw] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(255, 236, 186, 0.42) 0%, rgba(235, 186, 110, 0.14) 52%, transparent 75%)",
        }}
      />
      <div
        className="absolute -left-[8%] top-[10%] h-[50vh] w-[54vw] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(252, 246, 232, 0.44) 0%, rgba(244, 238, 224, 0.16) 55%, transparent 78%)",
        }}
      />

      {/* Faint twilight pinprick stars in upper warm-mint sky */}
      {TWILIGHT_STARS.map((star, idx) => (
        <span
          key={`lstar-${idx}`}
          className="animate-twinkle absolute h-1 w-1 rounded-full bg-[#FFFDF5]/75"
          style={{
            left: `${star.xPct}%`,
            top: `${star.yPct}%`,
            animationDelay: star.delay,
            boxShadow: "0 0 6px rgba(255, 245, 214, 0.65)",
          }}
        />
      ))}

      {/* Illustrated Lofi Timber Cabin, Mossy Rocky Shore, Campfire & Two Companions */}
      <svg
        ref={bottomSvgRef}
        viewBox="0 0 1440 230"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-0 h-32 w-full sm:h-44 md:h-52"
      >
        {/* Left foreground shoreline boulders & moss point */}
        <g data-deco-id="lakeside-shore-left">
          <g
            className={`festive-deco ${
              occludedIds.has("lakeside-shore-left")
                ? "festive-deco-out-bottom"
                : ""
            }`}
            style={{ transformOrigin: "110px 134px" }}
          >
            <path
              d="M0,124 Q85,112 185,124 Q214,132 226,140 Q120,142 0,140 Z"
              fill="#3F5C4A"
              stroke="#24332A"
              strokeWidth="2"
            />
            <ellipse
              cx="58"
              cy="130"
              rx="24"
              ry="9"
              fill="#B68B64"
              stroke="#2A342D"
              strokeWidth="2"
            />
            <ellipse
              cx="112"
              cy="134"
              rx="20"
              ry="8"
              fill="#977459"
              stroke="#2A342D"
              strokeWidth="2"
            />
            <ellipse
              cx="158"
              cy="136"
              rx="14"
              ry="5.5"
              fill="#C39A72"
              stroke="#2A342D"
              strokeWidth="1.8"
            />
          </g>
        </g>

        {/* Right rocky mossy clearing holding cabin & shared campfire clear above footer */}
        <g data-deco-id="lakeside-shore-right">
          <g
            className={`festive-deco ${
              occludedIds.has("lakeside-shore-right")
                ? "festive-deco-out-bottom"
                : ""
            }`}
            style={{ transformOrigin: "1080px 128px" }}
          >
            <path
              d="M845,136 Q940,108 1075,104 Q1220,102 1355,126 Q1285,142 1110,141 Q945,141 845,136 Z"
              fill="#46644F"
              stroke="#24332A"
              strokeWidth="2.2"
            />
            <path
              d="M905,132 Q1035,116 1170,124 Q1270,130 1320,130 Q1220,140 1080,140 Q960,140 905,132 Z"
              fill="#35503F"
            />
            {/* Shoreline stones */}
            <ellipse
              cx="922"
              cy="131"
              rx="20"
              ry="8"
              fill="#B98D67"
              stroke="#26312A"
              strokeWidth="2"
            />
            <ellipse
              cx="1032"
              cy="135"
              rx="22"
              ry="8"
              fill="#9B7558"
              stroke="#26312A"
              strokeWidth="2"
            />
            <ellipse
              cx="1218"
              cy="133"
              rx="24"
              ry="8.5"
              fill="#B68B64"
              stroke="#26312A"
              strokeWidth="2"
            />
            <ellipse
              cx="1282"
              cy="130"
              rx="20"
              ry="8"
              fill="#C79D74"
              stroke="#26312A"
              strokeWidth="2"
            />
          </g>
        </g>

        {/* Cozy Campfire & Two Companions Sharing the Lakeside View */}
        <g data-deco-id="lakeside-hearth" transform="translate(960, 74)">
          <rect x="-10" y="-8" width="90" height="68" fill="transparent" />
          <g
            className={`festive-deco ${
              occludedIds.has("lakeside-hearth") ? "festive-deco-out-bottom" : ""
            }`}
            style={{ transformOrigin: "36px 46px" }}
          >
            {/* Warm campfire halo */}
            <circle
              cx="34"
              cy="40"
              r={hearthBoost ? "32" : "24"}
              fill="#F5BE68"
              opacity={hearthBoost ? "0.38" : "0.26"}
            />
            {/* Pebble sandy clearing */}
            <ellipse
              cx="34"
              cy="54"
              rx="32"
              ry="8.5"
              fill="#BBA483"
              opacity="0.72"
            />
            {/* Campfire logs & stones */}
            <rect
              x="22"
              y="50"
              width="24"
              height="5"
              rx="2"
              transform="rotate(-12 34 52)"
              fill="#633D26"
              stroke="#26312A"
              strokeWidth="1.5"
            />
            <rect
              x="22"
              y="50"
              width="24"
              height="5"
              rx="2"
              transform="rotate(14 34 52)"
              fill="#7A4C30"
              stroke="#26312A"
              strokeWidth="1.5"
            />
            <circle cx="21" cy="56" r="3.2" fill="#8C7A68" stroke="#26312A" strokeWidth="1.2" />
            <circle cx="34" cy="58" r="3.4" fill="#9E8974" stroke="#26312A" strokeWidth="1.2" />
            <circle cx="47" cy="56" r="3.2" fill="#8C7A68" stroke="#26312A" strokeWidth="1.2" />
            {/* Animated campfire flame */}
            <g className="animate-campfire" style={{ transformOrigin: "34px 51px" }}>
              <path
                d="M34,26 C40,34 45,42 40,51 L28,51 C23,42 28,34 34,26 Z"
                fill="#CE7249"
              />
              <path
                d="M34,32 C38,38 41,44 37,51 L31,51 C27,44 30,38 34,32 Z"
                fill="#F4B860"
              />
              <path
                d="M34,39 C36,43 37,47 35,51 L33,51 C31,47 32,43 34,39 Z"
                fill="#FFF1C4"
              />
            </g>

            {/* Companion 1 (terracotta scarf) & Companion 2 (sage scarf) resting together */}
            <g transform="translate(56, 31)">
              <circle cx="8" cy="5" r="4.2" fill="#2A332D" />
              <path d="M2,20 Q8,10 15,20 Z" fill="#46382E" stroke="#242D27" strokeWidth="1.4" />
              <rect x="4" y="9" width="8" height="2.8" rx="1" fill="#CE7249" />
            </g>
            <g transform="translate(0, 33)">
              <circle cx="7" cy="5" r="4" fill="#2A332D" />
              <path d="M1,19 Q7,9 14,19 Z" fill="#3B4940" stroke="#242D27" strokeWidth="1.4" />
              <rect x="3" y="9" width="8" height="2.6" rx="1" fill="#5B7B65" />
            </g>
          </g>
        </g>

        {/* Illustrated Moss-Roofed A-Frame Timber Cabin */}
        <g data-deco-id="lakeside-cabin" transform="translate(1076, 4)">
          <rect x="-8" y="-2" width="138" height="140" fill="transparent" />
          <g
            className={`festive-deco ${
              occludedIds.has("lakeside-cabin") ? "festive-deco-out-bottom" : ""
            }`}
            style={{ transformOrigin: "62px 98px" }}
          >
            {/* Cabin soft ground glow */}
            <circle
              cx="48"
              cy="104"
              r={hearthBoost ? "62" : "44"}
              fill="#F6D07C"
              opacity={hearthBoost ? "0.26" : "0.14"}
            />

            {/* Metal stovepipe chimney */}
            <rect
              x="61"
              y="4"
              width="9"
              height="36"
              rx="1.5"
              fill="#6C7A74"
              stroke="#24312A"
              strokeWidth="2"
            />
            <rect x="59" y="2" width="13" height="4" rx="1" fill="#505D58" stroke="#24312A" strokeWidth="1.6" />

            {/* Side timber wall (right shaded face) */}
            <polygon
              points="74,64 114,52 114,128 74,138"
              fill="#7E4B2E"
              stroke="#24312A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />

            {/* Front timber wall */}
            <polygon
              points="18,64 46,28 74,64 74,138 18,136"
              fill="#A86B43"
              stroke="#24312A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Vertical cabin planks */}
            <line x1="30" y1="50" x2="30" y2="136" stroke="#24312A" strokeWidth="1.2" opacity="0.45" />
            <line x1="46" y1="30" x2="46" y2="137" stroke="#24312A" strokeWidth="1.2" opacity="0.45" />
            <line x1="62" y1="50" x2="62" y2="137" stroke="#24312A" strokeWidth="1.2" opacity="0.45" />

            {/* Warm glowing loft & main cottage windows */}
            <rect
              x="38"
              y="48"
              width="16"
              height="16"
              rx="1"
              fill="#F6D07C"
              stroke="#24312A"
              strokeWidth="1.8"
              className="animate-hearth"
            />
            <line x1="46" y1="48" x2="46" y2="64" stroke="#24312A" strokeWidth="1.4" />
            <line x1="38" y1="56" x2="54" y2="56" stroke="#24312A" strokeWidth="1.4" />

            <rect
              x="30"
              y="80"
              width="28"
              height="32"
              rx="1.5"
              fill="#F4C76A"
              stroke="#24312A"
              strokeWidth="2"
              className="animate-hearth"
            />
            <line x1="44" y1="80" x2="44" y2="112" stroke="#24312A" strokeWidth="1.8" />
            <line x1="30" y1="96" x2="58" y2="96" stroke="#24312A" strokeWidth="1.8" />

            {/* Side warm window */}
            <polygon
              points="86,84 102,80 102,102 86,106"
              fill="#DE9D55"
              stroke="#24312A"
              strokeWidth="1.8"
              className="animate-hearth"
            />

            {/* Steep roof slope with moss cover */}
            <polygon
              points="46,16 106,12 126,68 74,70"
              fill="#6C4932"
              stroke="#24312A"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M52,22 Q78,16 104,20 Q114,44 118,62 Q94,54 78,66 Q66,46 52,22 Z"
              fill="#5B7B65"
              opacity="0.88"
            />
            {/* Front gable roof overhang */}
            <polyline
              points="8,72 46,16 78,70"
              fill="none"
              stroke="#24312A"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="8,72 46,16 78,70"
              fill="none"
              stroke="#C28858"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </svg>

      {/* Animated Smoke, Campfire Embers, Shimmering Water Glints & Fireflies */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
