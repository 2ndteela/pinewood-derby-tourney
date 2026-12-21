import {
  shuffle, isHeatComplete, heatFinishers, pointsByCar, laneUsage, balancedSizes,
  snakeGroups, assignLanes, ordinal,
} from './common.js'
import { generateRoundRobin } from './roundRobin.js'

export const ELIMINATION = { SINGLE: 'single', DOUBLE: 'double' }
export const NON_QUALIFIERS = { OUT: 'out', LOSERS: 'losers' }

const POOL_NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

export function poolSizes(carCount) {
  return balancedSizes(carCount, 8)
}

// Pools: random split into pools of 4-8, each pool runs one round-robin round (every car in every lane).
export function initialBracketHeats(options, carCount, lanes) {
  const pools = []
  let remaining = shuffle(Array.from({ length: carCount }, (_, i) => i))
  poolSizes(carCount).forEach((size) => {
    pools.push(remaining.slice(0, size))
    remaining = remaining.slice(size)
  })

  // Interleave pools so the same cars aren't running back to back
  const perPool = pools.map((cars, p) => generateRoundRobin(cars.length, lanes, 1).map((heat) => ({
    ...heat,
    cars: heat.cars.map((c) => (c === null ? null : cars[c])),
    stage: 'pool',
    pool: p,
    round: 0,
    label: `Pool ${POOL_NAMES[p]}`,
  })))
  const longest = Math.max(0, ...perPool.map((p) => p.length))
  return Array.from({ length: longest }, (_, i) => perPool.map((p) => p[i]).filter(Boolean)).flat()
}

// Replays every completed heat to find who is still alive in each bracket.
export function bracketStatus(options, heats, carCount) {
  const double = options.elimination === ELIMINATION.DOUBLE
  const poolHeats = heats.filter((h) => h.stage === 'pool')
  const poolPoints = pointsByCar(poolHeats, carCount)
  const status = {
    phase: 'pool', winners: [], losers: [], champion: null, eliminated: [], poolPoints,
    round: 0, seeds: [],
  }
  if (poolHeats.length === 0 || !poolHeats.every(isHeatComplete)) return status

  // Seeding: top half of every pool, ranked by pool points
  const poolIds = [...new Set(poolHeats.map((h) => h.pool))]
  const qualifiers = []
  const nonQualifiers = []
  poolIds.forEach((p) => {
    const members = [...new Set(poolHeats.filter((h) => h.pool === p).flatMap((h) => h.cars))]
      .filter((c) => c !== null && c < carCount)
      .sort((a, b) => poolPoints[b] - poolPoints[a] || a - b)
    const cut = Math.ceil(members.length / 2)
    qualifiers.push(...members.slice(0, cut))
    nonQualifiers.push(...members.slice(cut))
  })
  const bySeed = (a, b) => poolPoints[b] - poolPoints[a] || a - b
  status.seeds = [...qualifiers].sort(bySeed)
  let winners = [...status.seeds]
  let losers = []

  if (double && options.nonQualifiers === NON_QUALIFIERS.LOSERS) {
    losers = [...nonQualifiers].sort(bySeed)
  } else {
    nonQualifiers.sort(bySeed).reverse().forEach((car) => status.eliminated.push({ car, round: 0, place: 0, bracket: 'pool' }))
  }

  const elimHeats = heats.filter((h) => h.stage === 'elim')
  const lastRound = elimHeats.reduce((max, h) => Math.max(max, h.round), 0)
  status.phase = 'elim'

  for (let r = 1; r <= lastRound; r++) {
    const roundHeats = elimHeats.filter((h) => h.round === r)
    if (!roundHeats.every(isHeatComplete)) { status.round = r; break }
    status.round = r

    const nextWinners = []
    const nextLosers = []
    const knockedOut = []
    roundHeats.forEach((heat) => {
      const finishers = heatFinishers(heat)
      const advance = heat.advance ?? Math.ceil(finishers.length / 2)
      finishers.forEach((f) => {
        const goesOn = f.place <= advance
        if (heat.bracket === 'W') {
          if (goesOn) nextWinners.push(f.car)
          else if (double) nextLosers.push(f.car)
          else knockedOut.push({ car: f.car, round: r, place: f.place, bracket: 'W', label: heat.label })
        } else if (heat.bracket === 'L') {
          if (goesOn) nextLosers.push(f.car)
          else knockedOut.push({ car: f.car, round: r, place: f.place, bracket: 'L', label: heat.label })
        } else if (heat.bracket === 'GF') {
          if (f.place === 1) status.champion = f.car
          else knockedOut.push({ car: f.car, round: r, place: f.place, bracket: 'GF', label: heat.label })
        }
      })
    })

    // Cars that sat out this round (byes) carry over
    const raced = new Set(roundHeats.flatMap((h) => h.cars))
    winners = [...winners.filter((c) => !raced.has(c)), ...nextWinners]
    losers = [...losers.filter((c) => !raced.has(c)), ...nextLosers]
    status.eliminated.push(...knockedOut.sort((a, b) => b.place - a.place))
  }

  status.winners = winners.sort(bySeed)
  status.losers = losers.sort(bySeed)
  if (status.champion === null && status.winners.length === 1 && status.losers.length === 0 && heats.every(isHeatComplete)) {
    status.champion = status.winners[0]
  }
  if (status.champion !== null) status.phase = 'done'
  return status
}

function makeHeats(cars, bracket, round, advance, usage, lanes, label) {
  return snakeGroups(cars, lanes).map((group) => ({
    cars: assignLanes(group, usage, lanes),
    results: [],
    stage: 'elim',
    bracket,
    round,
    advance: typeof advance === 'function' ? advance(group.length) : advance,
    label,
  }))
}

export function nextBracketHeats(options, heats, carCount, lanes) {
  if (heats.length === 0) return initialBracketHeats(options, carCount, lanes)
  if (heats.some((h) => !isHeatComplete(h))) return []
  const status = bracketStatus(options, heats, carCount)
  if (status.phase === 'done') return []

  const double = options.elimination === ELIMINATION.DOUBLE
  const round = status.round + 1
  const usage = laneUsage(heats, carCount, lanes)
  const half = (size) => Math.ceil(size / 2)
  const { winners, losers } = status

  if (!double) {
    if (winners.length <= 1) return []
    // The last heat of a single-elimination bracket is the final: one winner
    if (winners.length <= lanes) return makeHeats(winners, 'W', round, 1, usage, lanes, 'Final')
    return makeHeats(winners, 'W', round, half, usage, lanes, `Round ${round}`)
  }

  // Double elimination: both brackets race each round until each has one car, then a grand final.
  if (winners.length === 1 && losers.length <= 1) {
    if (losers.length === 0) return []
    return makeHeats([winners[0], losers[0]], 'GF', round, 1, usage, lanes, 'Grand Final')
  }

  const next = []
  if (losers.length > 1) {
    const finalLosers = winners.length === 1 && losers.length <= lanes
    next.push(...makeHeats(losers, 'L', round, finalLosers ? 1 : half, usage, lanes, finalLosers ? 'Losers Final' : `Losers R${round}`))
  }
  if (winners.length > 1) {
    const finalWinners = winners.length <= lanes
    next.push(...makeHeats(winners, 'W', round, finalWinners ? 1 : half, usage, lanes, finalWinners ? 'Winners Final' : `Winners R${round}`))
  }
  return next
}

export function bracketOrder(options, heats, carCount) {
  const status = bracketStatus(options, heats, carCount)
  if (status.phase === 'pool') {
    return Array.from({ length: carCount }, (_, i) => i)
      .sort((a, b) => status.poolPoints[b] - status.poolPoints[a] || a - b)
      .map((idx) => ({ idx, note: `Pool · ${status.poolPoints[idx]} pts` }))
  }

  const top = []
  if (status.champion !== null) top.push({ idx: status.champion, note: 'Won the bracket' })
  status.winners.filter((c) => c !== status.champion).forEach((idx) => top.push({ idx, note: 'Winners bracket' }))
  status.losers.filter((c) => c !== status.champion).forEach((idx) => top.push({ idx, note: 'Losers bracket' }))

  const out = [...status.eliminated].reverse().map(({ car, bracket, place, label }) => ({
    idx: car,
    note: bracket === 'pool' ? 'Out in pools'
      : /Final/.test(label) ? `${ordinal(place)} in ${label}`
        : `Out in ${label}`,
  }))
  return [...top, ...out]
}
