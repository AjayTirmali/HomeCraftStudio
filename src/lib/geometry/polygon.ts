import type { Point2D } from "@/types/architecture";

export function calculatePolygonArea(poly: Point2D[]): number {
  if (poly.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

export function calculatePolygonBounds(poly: Point2D[]): {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  length: number;
  centerX: number;
  centerY: number;
} {
  if (poly.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxX: 0,
      maxY: 0,
      width: 0,
      length: 0,
      centerX: 0,
      centerY: 0,
    };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(0, maxX - minX),
    length: Math.max(0, maxY - minY),
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

export function isPointInPolygon(point: Point2D, poly: Point2D[]): boolean {
  if (poly.length < 3) return false;
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distance2D(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function projectPointToSegment(
  p: Point2D,
  a: Point2D,
  b: Point2D
): { t: number; point: Point2D; distance: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    return { t: 0, point: { ...a }, distance: distance2D(p, a) };
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { t, point: proj, distance: distance2D(p, proj) };
}

export function polygonsOverlap(a: Point2D[], b: Point2D[]): boolean {
  if (a.length < 3 || b.length < 3) return false;
  const ba = calculatePolygonBounds(a);
  const bb = calculatePolygonBounds(b);
  const eps = 0.05;
  if (
    ba.maxX - eps <= bb.minX ||
    bb.maxX - eps <= ba.minX ||
    ba.maxY - eps <= bb.minY ||
    bb.maxY - eps <= ba.minY
  ) {
    return false;
  }
  // Check shrunk interior points to avoid flagging shared wall edges
  const ca = { x: ba.centerX, y: ba.centerY };
  const cb = { x: bb.centerX, y: bb.centerY };
  if (isPointInPolygon(ca, b) || isPointInPolygon(cb, a)) return true;

  for (const p of a) {
    const shrunk = {
      x: p.x + (ca.x - p.x) * 0.05,
      y: p.y + (ca.y - p.y) * 0.05,
    };
    if (isPointInPolygon(shrunk, b)) return true;
  }
  return false;
}

export function createRectPolygon(
  x: number,
  y: number,
  width: number,
  length: number
): Point2D[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + length },
    { x, y: y + length },
  ];
}
