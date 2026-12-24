// North is negative Z; east is positive X.
export const COMPASS_LABELS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;

export function normalizeHeading(degrees: number) {
  return ((degrees % 360) + 360) % 360;
}

export function headingLabel(degrees: number) {
  return COMPASS_LABELS[Math.round(normalizeHeading(degrees) / 45) % 8];
}

export function headingDegreesText(degrees: number) {
  return String(Math.round(normalizeHeading(degrees)) % 360).padStart(3, "0") + "°";
}

export function compassPoint(cx: number, cy: number, radius: number, degrees: number) {
  const angle = degrees * Math.PI / 180;
  return { x: cx + Math.sin(angle) * radius, y: cy - Math.cos(angle) * radius };
}
