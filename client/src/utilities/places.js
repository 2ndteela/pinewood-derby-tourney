// Heats store results as points per lane (1st = trackCount, then one less per place, 0 = open lane).
export function pointsToPlace(points, trackCount) {
  return points > 0 ? trackCount + 1 - points : null
}

export function placeToPoints(place, trackCount) {
  return place > 0 ? trackCount + 1 - place : 0
}

export function ordinal(n) {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`
}
