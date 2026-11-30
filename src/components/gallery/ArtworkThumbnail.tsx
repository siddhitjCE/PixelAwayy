"use client";

import { useEffect, useRef } from "react";

interface ArtworkThumbnailProps {
  bgColor: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  pixels: Array<{ x: number; y: number; color: string }>;
}

export function ArtworkThumbnail({
  bgColor,
  minX,
  maxX,
  minY,
  maxY,
  pixels,
}: ArtworkThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = Math.max(1, maxX - minX + 1);
    const height = Math.max(1, maxY - minY + 1);

    // Render to a capped internal resolution for crisp scaling
    const targetSize = 192;
    canvas.width = targetSize;
    canvas.height = targetSize;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetSize, targetSize);

    const scale = Math.min(targetSize / width, targetSize / height);
    const offsetX = (targetSize - width * scale) / 2;
    const offsetY = (targetSize - height * scale) / 2;

    for (const px of pixels) {
      ctx.fillStyle = px.color;
      const rx = offsetX + (px.x - minX) * scale;
      const ry = offsetY + (px.y - minY) * scale;
      const size = Math.max(1.5, scale);
      ctx.fillRect(Math.floor(rx), Math.floor(ry), Math.ceil(size), Math.ceil(size));
    }
  }, [bgColor, minX, maxX, minY, maxY, pixels]);

  return (
    <canvas
      ref={canvasRef}
      className="pixelated h-full w-full rounded-xl border border-[#E6DFD5] object-contain"
    />
  );
}
