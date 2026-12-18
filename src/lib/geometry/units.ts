import type { MeasurementUnit } from "@/types/architecture";

export const FT_TO_METERS = 0.3048;
export const METERS_TO_FT = 1 / FT_TO_METERS;

export function toMeters(value: number, unit: MeasurementUnit): number {
  return unit === "ft" ? value * FT_TO_METERS : value;
}

export function fromMeters(meters: number, unit: MeasurementUnit): number {
  return unit === "ft" ? meters * METERS_TO_FT : meters;
}

export function formatLength(value: number, unit: MeasurementUnit): string {
  if (unit === "ft") {
    const feet = Math.floor(value);
    const inches = Math.round((value - feet) * 12);
    if (inches === 12) return `${feet + 1}' 0"`;
    if (inches === 0) return `${feet}'`;
    return `${feet}' ${inches}"`;
  }
  return `${value.toFixed(2)} m`;
}

export function formatArea(area: number, unit: MeasurementUnit): string {
  return unit === "ft"
    ? `${Math.round(area).toLocaleString()} sq ft`
    : `${area.toFixed(1)} m²`;
}

export function defaultWallThickness(unit: MeasurementUnit): number {
  return unit === "ft" ? 0.5 : 0.15; // 6 inches or 15 cm
}

export function defaultCeilingHeight(unit: MeasurementUnit): number {
  return unit === "ft" ? 10 : 3.0;
}

export function defaultSlabThickness(unit: MeasurementUnit): number {
  return unit === "ft" ? 0.5 : 0.15;
}
