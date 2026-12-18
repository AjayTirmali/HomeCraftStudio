"use client";

import * as THREE from "three";
import { getMaterialById, type MaterialDefinition } from "./materialLibrary";

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getProceduralTexture(
  materialId: string,
  colorOverride?: string,
  quality: "low" | "balanced" | "high" = "balanced"
): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const mat = getMaterialById(materialId);
  if (mat.pattern === "solid") return null;

  const baseColor = colorOverride || mat.color;
  const res = quality === "low" ? 128 : quality === "balanced" ? 256 : 512;
  const key = `${mat.id}:${baseColor}:${res}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement("canvas");
  canvas.width = res;
  canvas.height = res;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, res, res);

  drawPattern(ctx, res, mat.pattern, baseColor);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  const rep = mat.repeatScale ?? 3;
  tex.repeat.set(rep, rep);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  textureCache.set(key, tex);
  return tex;
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  size: number,
  pattern: MaterialDefinition["pattern"],
  baseColor: string
) {
  if (pattern === "wood-plank") {
    const planks = 6;
    const h = size / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(0, i * h, size, h);
      ctx.strokeStyle = "rgba(30,20,10,0.28)";
      ctx.lineWidth = Math.max(1, size / 128);
      ctx.beginPath();
      ctx.moveTo(0, i * h);
      ctx.lineTo(size, i * h);
      ctx.stroke();
      // Subtle grain lines
      ctx.strokeStyle = "rgba(40,25,10,0.1)";
      for (let g = 1; g <= 3; g++) {
        ctx.beginPath();
        ctx.moveTo(0, i * h + (h * g) / 4);
        ctx.lineTo(size, i * h + (h * g) / 4);
        ctx.stroke();
      }
    }
  } else if (pattern === "tile-grid") {
    const cells = 4;
    const step = size / cells;
    ctx.strokeStyle = "rgba(30,41,59,0.25)";
    ctx.lineWidth = Math.max(1.5, size / 96);
    for (let i = 0; i <= cells; i++) {
      ctx.beginPath();
      ctx.moveTo(i * step, 0);
      ctx.lineTo(i * step, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * step);
      ctx.lineTo(size, i * step);
      ctx.stroke();
    }
  } else if (pattern === "marble-vein") {
    ctx.strokeStyle = "rgba(100,116,139,0.22)";
    ctx.lineWidth = Math.max(1, size / 128);
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      ctx.moveTo((v * size) / 4, 0);
      ctx.bezierCurveTo(
        size * 0.3,
        size * 0.35,
        size * 0.7,
        size * 0.65,
        ((v + 1) * size) / 4,
        size
      );
      ctx.stroke();
    }
  } else if (pattern === "brick") {
    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    ctx.strokeStyle = "rgba(240,240,235,0.38)";
    ctx.lineWidth = Math.max(1.5, size / 100);
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : cw / 2;
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(size, r * rh);
      ctx.stroke();
      for (let c = 0; c <= cols; c++) {
        const x = (c * cw + offset) % size;
        ctx.beginPath();
        ctx.moveTo(x, r * rh);
        ctx.lineTo(x, (r + 1) * rh);
        ctx.stroke();
      }
    }
  } else if (pattern === "stone") {
    const rows = 5;
    const rh = size / rows;
    ctx.strokeStyle = "rgba(15,23,42,0.35)";
    ctx.lineWidth = Math.max(1.5, size / 96);
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.05)";
      ctx.fillRect(0, r * rh, size, rh);
      ctx.strokeRect(0, r * rh, size * 0.55, rh);
      ctx.strokeRect(size * 0.55, r * rh, size * 0.45, rh);
    }
  } else if (pattern === "concrete") {
    for (let i = 0; i < 180; i++) {
      const x = ((i * 73) % 97) * (size / 97);
      const y = ((i * 137) % 89) * (size / 89);
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (pattern === "fabric") {
    ctx.strokeStyle = "rgba(0,0,0,0.06)";
    ctx.lineWidth = 1;
    const step = Math.max(4, size / 32);
    for (let i = 0; i < size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (pattern === "slat") {
    const slats = 12;
    const sw = size / slats;
    for (let i = 0; i < slats; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.14)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(i * sw, 0, sw * 0.25, size);
    }
  }
  void baseColor;
}
