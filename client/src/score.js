// Show our 0 to 100 score as a 0.0 to 5.0 rating (rounded DOWN so it always matches the band)
export function formatRating(score) {
  if (score === null || score === undefined) return '?';   // unknown, but a real 0 shows as 0.0
  return (Math.floor(score / 2) / 10).toFixed(1);
}