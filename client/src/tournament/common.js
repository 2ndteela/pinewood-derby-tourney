// Shared helpers for tournament generation. Heats look like:
// { cars: [carIdx | null per lane], results: [points per lane], stage, round, label, ... }
// Points: 1st = 4, 2nd = 3, 3rd = 2, 4th = 1, empty lane = 0.

export function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function isHeatComplete(heat) {
  return heat.cars.every((c, lane) => c === null || c === undefined || heat.results?.[lane] > 0)
}

// [{ car, lane, points, place }] for occupied lanes, best finish first.
export function heatFinishers(heat) {
  const finishers = heat.cars
    .map((car, lane) => ({ car, lane, points: heat.results?.[lane] || 0 }))
    .filter((f) => f.car !== null && f.car !== undefined)
    .sort((a, b) => b.points - a.points)
  return finishers.map((f, idx) => ({ ...f, place: idx + 1 }))
}

export function pointsByCar(heats, carCount) {
  const points = Array(carCount).fill(0)
  heats.forEach((heat) => heatFinishers(heat).forEach(({ car, points: p }) => {
    if (car < carCount) points[car] += p
  }))
  return points
}

export function laneUsage(heats, carCount, lanes) {
  const usage = Array.from({ length: carCount }, () => Array(lanes).fill(0))
  heats.forEach((heat) => heat.cars.forEach((car, lane) => {
    if (car !== null && car !== undefined && usage[car] && lane < lanes) usage[car][lane] += 1
  }))
  return usage
}

export function opponentCounts(heats, carCount) {
  const met = Array.from({ length: carCount }, () => Array(carCount).fill(0))
  heats.forEach((heat) => {
    const cars = heat.cars.filter((c) => c !== null && c !== undefined && c < carCount)
    cars.forEach((a) => cars.forEach((b) => { if (a !== b) met[a][b] += 1 }))
  })
  return met
}

// Sizes for splitting `count` cars into as few heats as possible, as evenly as possible.
// 10 cars on 4 lanes -> [4, 3, 3] rather than [4, 4, 2].
export function balancedSizes(count, lanes) {
  if (count <= 0) return []
  const groups = Math.ceil(count / lanes)
  const base = Math.floor(count / groups)
  const extra = count % groups
  return Array.from({ length: groups }, (_, i) => base + (i < extra ? 1 : 0))
}

// Seeded split: seed order is snaked across groups so top seeds don't meet early.
export function snakeGroups(seededCars, lanes) {
  const sizes = balancedSizes(seededCars.length, lanes)
  const n = sizes.length
  const groups = sizes.map(() => [])
  const snake = (i) => { const c = i % (2 * n); return c < n ? c : 2 * n - 1 - c }
  let i = 0
  seededCars.forEach((car) => {
    let g = snake(i++)
    while (groups[g].length >= sizes[g]) g = snake(i++)
    groups[g].push(car)
  })
  return groups
}

function lanePermutations(lanes, k, prefix = [], out = []) {
  if (prefix.length === k) { out.push(prefix); return out }
  for (let l = 0; l < lanes; l++) {
    if (!prefix.includes(l)) lanePermutations(lanes, k, [...prefix, l], out)
  }
  return out
}

// Place cars into lanes, favouring lanes each car has used least so far.
export function assignLanes(cars, usage, lanes) {
  const options = lanePermutations(lanes, cars.length)
  let best = options[0]
  let bestCost = Infinity
  shuffle(options).forEach((perm) => {
    const cost = perm.reduce((sum, lane, i) => sum + ((usage[cars[i]]?.[lane] || 0) ** 2), 0)
    if (cost < bestCost) { bestCost = cost; best = perm }
  })
  const laneCars = Array(lanes).fill(null)
  best.forEach((lane, i) => { laneCars[lane] = cars[i] })
  // Count this heat so later heats in the same round see it
  best.forEach((lane, i) => { if (usage[cars[i]]) usage[cars[i]][lane] += 1 })
  return laneCars
}

// Every listed car runs once in every lane. Cars beyond `lanes` are not supported here.
export function laneRotationHeats(cars, lanes, meta) {
  const padded = [...cars, ...Array(Math.max(0, lanes - cars.length)).fill(null)]
  return Array.from({ length: lanes }, (_, h) => ({
    cars: Array.from({ length: lanes }, (_, l) => padded[(l + h) % lanes]),
    results: [],
    ...meta,
  }))
}

export function ordinal(n) {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`
}
