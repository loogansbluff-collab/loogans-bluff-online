// Virtual play money only. Existing ledger entries are whole legacy points.
// Keep the conversion at the presentation boundary until a cents ledger is introduced.
export function formatLooganBucksCents(cents: number): string {
  if (!Number.isSafeInteger(cents)) throw new RangeError("Invalid Loogan Bucks amount");
  const magnitude = Math.abs(cents);
  return (cents < 0 ? "-" : "") + "$" +
    Math.floor(magnitude / 100).toLocaleString("en-CA") + "." +
    String(magnitude % 100).padStart(2, "0");
}

export function formatLegacyPointsAsLooganBucks(points: number): string {
  if (!Number.isSafeInteger(points) || points < 0) throw new RangeError("Invalid legacy points");
  return formatLooganBucksCents(points * 100);
}
