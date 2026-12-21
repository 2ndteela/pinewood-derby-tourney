// Round robin built from rotation charts. In one round with lane offsets O, heat h puts
// car (h + O[lane]) mod N in each lane, so every car runs exactly once per lane.
// Car c meets c + d for every pairwise offset difference d, so rounds are picked
// greedily to cover differences not seen yet, until every car has met every other car.

function combinations(values, k, start = 0, prefix = [], out = []) {
  if (prefix.length === k) { out.push(prefix); return out }
  for (let i = start; i < values.length; i++) combinations(values, k, i + 1, [...prefix, values[i]], out)
  return out
}

function differences(offsets, N) {
  const diffs = new Set()
  offsets.forEach((a) => offsets.forEach((b) => { if (a !== b) diffs.add(((a - b) % N + N) % N) }))
  return diffs
}

// Smallest circular gap between offsets: a bigger gap means a car waits longer between its heats.
function minGap(offsets, N) {
  const sorted = [...offsets].sort((a, b) => a - b)
  let gap = N
  sorted.forEach((o, i) => {
    const next = i === sorted.length - 1 ? sorted[0] + N : sorted[i + 1]
    gap = Math.min(gap, next - o)
  })
  return gap
}

const planCache = new Map()

// Offset sets for every round needed for full coverage.
export function roundRobinPlan(carCount, lanes) {
  const key = `${carCount}:${lanes}`
  if (planCache.has(key)) return planCache.get(key)

  const N = Math.max(carCount, lanes)
  const candidates = combinations(Array.from({ length: N - 1 }, (_, i) => i + 1), lanes - 1)
    .map((rest) => [0, ...rest])
    .map((offsets) => ({ offsets, diffs: differences(offsets, N), gap: minGap(offsets, N) }))

  const covered = new Set()
  const plan = []
  while (covered.size < N - 1 && plan.length < N) {
    let best = null
    let bestScore = -1
    candidates.forEach((c) => {
      let gain = 0
      c.diffs.forEach((d) => { if (!covered.has(d)) gain += 1 })
      const score = gain * 1000 + c.gap
      if (gain > 0 && score > bestScore) { best = c; bestScore = score }
    })
    if (!best) break
    best.diffs.forEach((d) => covered.add(d))
    plan.push(best.offsets)
  }

  // With fewer cars than lanes, one round already puts everyone together.
  if (plan.length === 0) plan.push(Array.from({ length: lanes }, (_, i) => i))
  planCache.set(key, plan)
  return plan
}

export function maxRoundRobinRounds(carCount, lanes) {
  if (carCount < 2) return 1
  return roundRobinPlan(carCount, lanes).length
}

export function generateRoundRobin(carCount, lanes, rounds) {
  if (carCount < 1) return []
  const N = Math.max(carCount, lanes)
  const plan = roundRobinPlan(carCount, lanes).slice(0, Math.max(1, rounds))
  return plan.flatMap((offsets, r) => Array.from({ length: N }, (_, h) => {
    const cars = offsets.map((o) => (h + o) % N).map((c) => (c < carCount ? c : null))
    return { cars, results: [], stage: 'roundRobin', round: r + 1, label: `Round ${r + 1}` }
  }).filter((heat) => heat.cars.some((c) => c !== null)))
}

// How many distinct opponents each car meets with this many rounds (same for every car).
export function roundRobinCoverage(carCount, lanes, rounds) {
  if (carCount < 2) return 0
  const N = Math.max(carCount, lanes)
  const covered = new Set()
  roundRobinPlan(carCount, lanes).slice(0, rounds).forEach((offsets) => differences(offsets, N).forEach((d) => covered.add(d)))
  return Math.min(covered.size, carCount - 1)
}
