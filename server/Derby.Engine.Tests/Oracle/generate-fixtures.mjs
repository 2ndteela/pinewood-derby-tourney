// Runs the original JS engine (client/src/tournament) through simulated races and writes the
// heats and standings it produced to ../Fixtures. The C# tests replay the same races and must
// match heat for heat. Re-run after changing the JS engine:
//   node server/Derby.Engine.Tests/Oracle/generate-fixtures.mjs
//
// Both engines get the same seeded RNG (mulberry32, reseeded per call from seed + heat count),
// and results come from fixed per-car speeds, so nothing here is random.

import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  generateInitialHeats, generateNextHeats, tournamentOrder, isHeatComplete,
} from '../../../client/src/tournament/index.js'
import { getFullCarStats, assignPlacements } from '../../../client/src/utilities/data.js'

const here = dirname(fileURLToPath(import.meta.url))

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

const forCall = (seed, heatsSoFar) => mulberry32((seed ^ Math.imul(heatsSoFar + 1, 0x9E3779B1)) >>> 0)

// Points the way the C# engine scores places: 1st = lane count, one less per place after.
function runHeat(heat, speeds, lanes) {
  const order = heat.cars
    .map((car, lane) => ({ car, lane }))
    .filter((f) => f.car !== null && f.car !== undefined)
    .sort((a, b) => speeds[b.car] - speeds[a.car] || a.lane - b.lane)
  const results = Array(lanes).fill(0)
  order.forEach((f, idx) => { results[f.lane] = lanes - idx })
  heat.results = results
}

function simulate(tournament, carCount, lanes, seed) {
  const speedRng = mulberry32((seed ^ 0xA5A5A5A5) >>> 0)
  const speeds = Array.from({ length: carCount }, () => speedRng())
  const random = Math.random

  Math.random = forCall(seed, 0)
  const heats = generateInitialHeats(tournament, carCount, lanes).map((h) => ({ ...h, results: [] }))
  for (let guard = 0; guard < 2000; guard++) {
    const next = heats.find((h) => !isHeatComplete(h))
    if (next) { runHeat(next, speeds, lanes); continue }
    Math.random = forCall(seed, heats.length)
    const more = generateNextHeats(tournament, heats, carCount, lanes)
    if (more.length === 0) break
    heats.push(...more.map((h) => ({ ...h, results: [] })))
  }
  Math.random = random

  // Standings exactly as views/Results/Results.jsx builds them
  const division = (idx) => (idx % 5 === 4 ? 'exhibition' : 'competitor')
  const carsWithStats = Array.from({ length: carCount }, (_, idx) => {
    const stats = getFullCarStats(idx, heats)
    return { idx, division: division(idx), total: stats.total, heatsRun: stats.heatsRun.length }
  })
  const order = tournamentOrder(tournament, heats, carCount)
  const ordered = order
    ? order.map(({ idx, note }) => ({ ...carsWithStats[idx], note }))
    : [...carsWithStats].sort((a, b) => b.total - a.total || a.idx - b.idx)
  const standings = assignPlacements(ordered).map((s) => ({
    car: s.idx, place: s.place, overall: s.overall, note: s.note ?? null, heatsRun: s.heatsRun, total: s.total,
  }))

  return {
    carCount,
    lanes,
    seed,
    speeds,
    heats: heats.map((h) => ({
      cars: h.cars.map((c) => c ?? null),
      results: h.results,
      stage: h.stage,
      round: h.round,
      label: h.label,
      bracket: h.bracket ?? null,
      pool: h.pool ?? null,
      advance: h.advance ?? null,
    })),
    standings,
  }
}

const DEFAULTS = { rounds: null, elimination: 'single', nonQualifiers: 'out', mode: 'topCut', strikes: 2 }
const SEEDS = [1, 20261219]

const suites = {
  roundRobin: {
    variants: [{ rounds: null }, { rounds: 1 }, { rounds: 2 }],
    cars: [2, 3, 5, 8, 12, 17],
    lanes: [2, 3, 4, 6],
  },
  bracket: {
    variants: [
      { elimination: 'single' },
      { elimination: 'double', nonQualifiers: 'out' },
      { elimination: 'double', nonQualifiers: 'losers' },
    ],
    cars: [2, 3, 5, 8, 12, 17, 24, 33],
    lanes: [2, 3, 4, 6],
  },
  // The JS engine caps a heat's points swing at 3 (its fixed 4-3-2-1 scoring); the C# engine
  // uses lanes - 1. They agree on 4 lanes, so top cut is only compared there.
  swissTopCut: {
    type: 'swiss',
    variants: [{ mode: 'topCut' }],
    cars: [2, 3, 5, 8, 12, 17, 24, 33],
    lanes: [4],
  },
  swissStrikeOut: {
    type: 'swiss',
    variants: [{ mode: 'strikeOut', strikes: 1 }, { mode: 'strikeOut', strikes: 2 }, { mode: 'strikeOut', strikes: 3 }],
    cars: [2, 3, 5, 8, 12, 17, 24, 33],
    lanes: [2, 3, 4, 6],
  },
}

for (const [name, suite] of Object.entries(suites)) {
  const type = suite.type || name
  const cases = []
  suite.variants.forEach((variant) => suite.cars.forEach((carCount) => suite.lanes.forEach((lanes) => SEEDS.forEach((seed) => {
    const tournament = { ...DEFAULTS, ...variant, type }
    cases.push({ tournament, ...simulate(tournament, carCount, lanes, seed) })
  }))))
  const file = join(here, '..', 'Fixtures', `${name}.json`)
  writeFileSync(file, JSON.stringify(cases))
  console.log(`${name}: ${cases.length} cases -> ${file}`)
}
