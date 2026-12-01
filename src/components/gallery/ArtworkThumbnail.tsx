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

    const targetSize = 192;
    canvas.width = targetSize;
    canvas.height = targetSize;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetSize, targetSize);

    if (pixels.length === 0) {
      return;
    }

    let boxMinX = minX;
    let boxMaxX = maxX;
    let boxMinY = minY;
    let boxMaxY = maxY;

    if (boxMaxX <= boxMinX && boxMaxY <= boxMinY) {
      boxMinX = pixels[0].x;
      boxMaxX = pixels[0].x;
      boxMinY = pixels[0].y;
      boxMaxY = pixels[0].y;
      for (const px of pixels) {
        if (px.x < boxMinX) boxMinX = px.x;
        if (px.x > boxMaxX) boxMaxX = px.x;
        if (px.y < boxMinY) boxMinY = px.y;
        if (px.y > boxMaxY) boxMaxY = px.y;
      }
    }

    const pad = 2;
    const spanX = Math.max(1, boxMaxX - boxMinX + 1 + pad * 2);
    const spanY = Math.max(1, boxMaxY - boxMinY + 1 + pad * 2);

    const scale = Math.min(targetSize / spanX, targetSize / spanY, 16);
    const offsetX = (targetSize - spanX * scale) / 2;
    const offsetY = (targetSize - spanY * scale) / 2;

    for (const px of pixels) {
      ctx.fillStyle = px.color;
      const rx = offsetX + (px.x - boxMinX + pad) * scale;
      const ry = offsetY + (px.y - boxMinY + pad) * scale;
      const size = Math.max(2, scale);
      ctx.fillRect(Math.floor(rx), Math.floor(ry), Math.ceil(size), Math.ceil(size));
    }
  }, [bgColor, minX, maxX, minY, maxY, pixels]);

  return (
    <canvas
      ref={canvasRef}
      className="pixelated h-full w-full rounded-xl border border-[var(--border-soft)] object-contain"
    />
  );
}
