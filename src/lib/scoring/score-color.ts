/**
 * Map a 0-10 score to a red→yellow→green HSL gradient pair.
 * Shared by SubscoresGrid (detail page), SubscorePill (feed cards), and
 * the home Rate-Latest card so the visual language stays consistent.
 */
export function scoreColors(score: number) {
  const clamped = Math.max(0, Math.min(10, score));
  const hue = (clamped / 10) * 120;
  const lightness =
    clamped >= 5 ? 45 - (clamped - 5) * 2 : 55 - (5 - clamped) * 1;
  const main = `hsl(${hue}, 70%, ${lightness}%)`;
  const edge = `hsl(${hue}, 75%, ${Math.max(lightness - 12, 22)}%)`;
  return { main, edge };
}
