import { isHeatComplete } from '../tournament/common.js'

const POSITION_KEYS = { 4: 'firsts', 3: 'seconds', 2: 'thirds', 1: 'fourths' }

// Totals for one car across every heat that has results.
export function getFullCarStats(idx, heats = []) {
  const stats = { firsts: 0, seconds: 0, thirds: 0, fourths: 0, total: 0, heatsRun: [] }

  heats.forEach((heat, heatIdx) => {
    const lane = heat.cars.indexOf(idx)
    if (lane === -1 || !isHeatComplete(heat) || !(heat.results?.[lane] > 0)) return
    const points = heat.results[lane]
    stats[POSITION_KEYS[points]] += 1
    stats.total += points
    stats.heatsRun.push({ ...heat, number: heatIdx + 1, index: heatIdx })
  })

  return stats
}

export function getCarTracks(carId, heats) {
  const tracks = []

  heats.forEach((heat) => {
    const trackIndex = heat.cars.indexOf(carId)
    if (trackIndex !== -1) {
      tracks.push(trackIndex)
    }
  })

  return tracks
}

export const DIVISIONS = {
  COMPETITOR: 'competitor',
  EXHIBITION: 'exhibition',
}

export const DIVISION_OPTIONS = [
  { label: 'Competitor', value: DIVISIONS.COMPETITOR },
  { label: 'Exhibition', value: DIVISIONS.EXHIBITION },
]

// Cars saved before divisions existed have no field; treat them as competitors.
export function getDivision(car) {
  return car?.division === DIVISIONS.EXHIBITION ? DIVISIONS.EXHIBITION : DIVISIONS.COMPETITOR
}

// Takes cars already sorted by true finish order. Adds `overall` (true placement) and
// `place` (awarded placement: all competitors first, exhibition cars fill the slots after).
export function assignPlacements(orderedCars) {
  const withOverall = orderedCars.map((c, idx) => ({ ...c, overall: idx + 1, division: getDivision(c) }))
  const competitors = withOverall.filter((c) => c.division === DIVISIONS.COMPETITOR)
  const exhibition = withOverall.filter((c) => c.division === DIVISIONS.EXHIBITION)

  return [...competitors, ...exhibition].map((c, idx) => ({ ...c, place: idx + 1 }))
}
