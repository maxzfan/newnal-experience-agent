/**
 * Blend the AI-only composite score with the user's self-rated enjoyment.
 *
 * The stored `forYouScore` is the equal-weighted mean of 7 AI subscores.
 * When the user has rated their own enjoyment, we include it as the 8th
 * dimension at display time — this lets a slider edit on the home Rate
 * card update the overall number immediately without re-scoring.
 *
 * If `userEnjoyment` is absent, returns the AI score unchanged.
 */
const AI_SUBSCORE_COUNT = 7;

export function blendedComposite(
  aiForYouScore: number | null | undefined,
  userEnjoyment: number | null | undefined
): number | null {
  if (aiForYouScore == null) return null;
  if (userEnjoyment == null || !Number.isFinite(userEnjoyment)) {
    return aiForYouScore;
  }
  const clamped = Math.max(0, Math.min(10, userEnjoyment));
  const blended =
    (aiForYouScore * AI_SUBSCORE_COUNT + clamped) / (AI_SUBSCORE_COUNT + 1);
  return Math.round(blended * 10) / 10;
}
