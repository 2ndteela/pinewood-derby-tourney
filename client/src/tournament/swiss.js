import {
  shuffle, isHeatComplete, heatFinishers, pointsByCar, laneUsage, opponentCounts,
  balancedSizes, assignLanes, laneRotationHeats, ordinal,
} from './common.js'

export const SWISS_MODES = { TOP_CUT: 'topCut', STRIKE_OUT: 'strikeOut' }

// Most points a car can gain on another in one heat (1st = 4 vs 4th = 1).
const MAX_SWING = 3

export function swissMaxRounds(carCount) {
  return Math.ceil(Math.log2(Math.max(2, carCount))) + 2
}

// Bottom half of a heat earns a strike: 3rd/4th of 4, 3rd of 3, 2nd of 2.
function strikesFromHeat(heat) {
  const finishers = heatFinishers(heat)
  const safe = Math.ceil(finishers.length / 2)
  return finishers.filter((f) => f.place > safe).map((f) => f.car)
}

export function swissStatus(options, heats, carCount) {
  const swissHeats = heats.filter((h) => h.stage === 'swiss')
  const finalHeats = heats.filter((h) => h.stage === 'final')
  const rounds = swissHeats.reduce((max, h) => Math.max(max, h.round), 0)
  const points = pointsByCar(swissHeats, carCount)
  const strikes = Array(carCount).fill(0)
  const outRound = Array(carCount).fill(null)
  const maxStrikes = options.strikes || 2

  for (let r = 1; r <= rounds; r++) {
    swissHeats.filter((h) => h.round === r && isHeatComplete(h)).forEach((heat) => {
      strikesFromHeat(heat).forEach((car) => {
        strikes[car] += 1
        if (strikes[car] >= maxStrikes && outRound[car] === null) outRound[car] = r
      })
    })
  }

  const active = Array.from({ length: carCount }, (_, i) => i).filter((i) => outRound[i] === null)
  return { swissHeats, finalHeats, rounds, points, strikes, outRound, active, maxStrikes }
}

// Group cars of similar standing, avoiding rematches where a close alternative exists.
function pairRound(orderedCars, met, lanes) {
  const pool = [...orderedCars]
  return balancedSizes(pool.length, lanes).map((size) => {
    const group = [pool.shift()]
    while (group.length < size) {
      const window = pool.slice(0, 6)
      let bestIdx = 0
      let bestCost = Infinity
      window.forEach((car, idx) => {
        const rematches = group.reduce((sum, g) => sum + (met[car]?.[g] || 0), 0)
        const cost = rematches * 10 + idx
        if (cost < bestCost) { bestCost = cost; bestIdx = idx }
      })
      group.push(pool.splice(bestIdx, 1)[0])
    }
    return group
  })
}

function buildRound(cars, status, heats, carCount, lanes) {
  const round = status.rounds + 1
  const ordered = round === 1
    ? shuffle(cars)
    : shuffle(cars).sort((a, b) => status.points[b] - status.points[a])
  const met = opponentCounts(heats, carCount)
  const usage = laneUsage(heats, carCount, lanes)
  return pairRound(ordered, met, lanes).map((group) => ({
    cars: assignLanes(group, usage, lanes),
    results: [],
    stage: 'swiss',
    round,
    label: `Swiss R${round}`,
  }))
}

function standingsOrder(status) {
  return Array.from({ length: status.points.length }, (_, i) => i)
    .sort((a, b) => status.points[b] - status.points[a] || a - b)
}

function topCutDone(status, carCount) {
  if (status.rounds === 0) return false
  const order = standingsOrder(status)
  const remaining = swissMaxRounds(carCount) - status.rounds
  const lead = carCount > 1 ? status.points[order[0]] - status.points[order[1]] : Infinity
  return remaining <= 0 || lead > remaining * MAX_SWING
}

export function nextSwissHeats(options, heats, carCount, lanes) {
  if (heats.some((h) => !isHeatComplete(h))) return []
  const status = swissStatus(options, heats, carCount)

  if (options.mode === SWISS_MODES.STRIKE_OUT) {
    if (status.rounds > 0 && status.active.length <= 1) return []
    return buildRound(status.active, status, heats, carCount, lanes)
  }

  // Top cut: Swiss rounds until the leader is clinched or the round cap, then a lane-rotation final.
  if (status.finalHeats.length > 0) return []
  if (!topCutDone(status, carCount)) {
    return buildRound(Array.from({ length: carCount }, (_, i) => i), status, heats, carCount, lanes)
  }
  const finalists = standingsOrder(status).slice(0, Math.min(lanes, carCount))
  return laneRotationHeats(finalists, lanes, { stage: 'final', round: status.rounds + 1, label: 'Top Cut Final' })
}

export function initialSwissHeats(options, carCount, lanes) {
  return nextSwissHeats(options, [], carCount, lanes)
}

export function swissOrder(options, heats, carCount) {
  const status = swissStatus(options, heats, carCount)

  if (options.mode === SWISS_MODES.STRIKE_OUT) {
    const done = status.rounds > 0 && status.active.length <= 1 && heats.every(isHeatComplete)
    return Array.from({ length: carCount }, (_, i) => i)
      .sort((a, b) => (status.outRound[b] ?? Infinity) - (status.outRound[a] ?? Infinity)
        || status.points[b] - status.points[a] || a - b)
      .map((idx) => ({
        idx,
        note: status.outRound[idx] === null
          ? (done ? 'Last car standing' : `${status.strikes[idx]} strike${status.strikes[idx] === 1 ? '' : 's'}`)
          : `Out in R${status.outRound[idx]}`,
      }))
  }

  const finalPoints = pointsByCar(status.finalHeats, carCount)
  const finalists = new Set(status.finalHeats.flatMap((h) => h.cars).filter((c) => c !== null))
  const finalDone = status.finalHeats.length > 0 && status.finalHeats.every(isHeatComplete)
  return Array.from({ length: carCount }, (_, i) => i)
    .sort((a, b) => (finalists.has(b) - finalists.has(a))
      || finalPoints[b] - finalPoints[a]
      || status.points[b] - status.points[a] || a - b)
    .map((idx, pos) => ({
      idx,
      note: finalists.has(idx)
        ? (finalDone ? `${ordinal(pos + 1)} in final · ${finalPoints[idx]} pts` : `Finalist · ${finalPoints[idx]} pts`)
        : `${status.points[idx]} Swiss pts`,
    }))
}
