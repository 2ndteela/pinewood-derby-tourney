import { generateRoundRobin, maxRoundRobinRounds, roundRobinCoverage } from './roundRobin.js'
import { nextSwissHeats, initialSwissHeats, swissOrder, SWISS_MODES, swissMaxRounds } from './swiss.js'
import { nextBracketHeats, initialBracketHeats, bracketOrder, ELIMINATION, NON_QUALIFIERS, poolSizes } from './elimination.js'
import { isHeatComplete } from './common.js'

export { SWISS_MODES, ELIMINATION, NON_QUALIFIERS, maxRoundRobinRounds, roundRobinCoverage, swissMaxRounds, poolSizes, isHeatComplete }

export const TOURNAMENT_TYPES = {
  ROUND_ROBIN: 'roundRobin',
  BRACKET: 'bracket',
  SWISS: 'swiss',
  CUSTOM: 'custom',
}

export const TOURNAMENT_LABELS = {
  roundRobin: 'Round Robin',
  bracket: 'Bracket',
  swiss: 'Swiss',
  custom: 'Custom',
}

export const DEFAULT_TOURNAMENT = {
  type: TOURNAMENT_TYPES.CUSTOM,
  rounds: null, // round robin; null = full coverage
  elimination: ELIMINATION.SINGLE,
  nonQualifiers: NON_QUALIFIERS.OUT,
  mode: SWISS_MODES.TOP_CUT,
  strikes: 2,
}

// Older saved brackets have no tournament; they were hand-built heats.
export function normalizeTournament(tournament) {
  return { ...DEFAULT_TOURNAMENT, ...(tournament || {}) }
}

// Bracket and Swiss build each round from the results of the one before.
export function isDynamic(tournament) {
  return [TOURNAMENT_TYPES.BRACKET, TOURNAMENT_TYPES.SWISS].includes(tournament?.type)
}

export function roundRobinRounds(tournament, carCount, lanes) {
  const max = maxRoundRobinRounds(carCount, lanes)
  return Math.min(max, Math.max(1, tournament.rounds ?? max))
}

export function generateInitialHeats(tournament, carCount, lanes) {
  switch (tournament.type) {
    case TOURNAMENT_TYPES.ROUND_ROBIN:
      return generateRoundRobin(carCount, lanes, roundRobinRounds(tournament, carCount, lanes))
    case TOURNAMENT_TYPES.BRACKET:
      return initialBracketHeats(tournament, carCount, lanes)
    case TOURNAMENT_TYPES.SWISS:
      return initialSwissHeats(tournament, carCount, lanes)
    default:
      return null
  }
}

// Heats to append once every existing heat has results. Empty when the tournament is over.
export function generateNextHeats(tournament, heats, carCount, lanes) {
  if (!heats.every(isHeatComplete)) return []
  switch (tournament.type) {
    case TOURNAMENT_TYPES.BRACKET:
      return nextBracketHeats(tournament, heats, carCount, lanes)
    case TOURNAMENT_TYPES.SWISS:
      return nextSwissHeats(tournament, heats, carCount, lanes)
    default:
      return []
  }
}

// Finish order from the tournament's own rules: [{ idx, note }], best first.
// Null means rank by total points (round robin and custom).
export function tournamentOrder(tournament, heats, carCount) {
  switch (tournament.type) {
    case TOURNAMENT_TYPES.BRACKET:
      return bracketOrder(tournament, heats, carCount)
    case TOURNAMENT_TYPES.SWISS:
      return swissOrder(tournament, heats, carCount)
    default:
      return null
  }
}
