import React from 'react'
import { Slider, Typography, Alert } from 'antd'
import {
  TOURNAMENT_TYPES, maxRoundRobinRounds, roundRobinCoverage, roundRobinRounds, swissMaxRounds, poolSizes, SWISS_MODES,
} from '../../tournament'
import Field from './Field'
import './tournamentOptions.css'

const { Text } = Typography

// Format details that depend on how many cars are racing, shown once the cars are in.
function RoundRobinPlan({ tournament, setTournament, carCount, lanes }) {
  const max = maxRoundRobinRounds(carCount, lanes)
  const rounds = roundRobinRounds(tournament, carCount, lanes)
  const heatsPerRound = Math.max(carCount, lanes)
  const met = roundRobinCoverage(carCount, lanes, rounds)

  return (
    <Field
      label={`Rounds: ${rounds} of ${max}`}
      hint={`${rounds * lanes} heats per car · ${rounds * heatsPerRound} heats total · each car races ${met} of ${carCount - 1} other cars`}
    >
      {max > 1
        ? <Slider min={1} max={max} value={rounds} onChange={(value) => setTournament({ rounds: value })} marks={{ 1: '1', [max]: `${max} (everyone)` }} />
        : <Text type='secondary'>One round already has every car racing every other car.</Text>}
    </Field>
  )
}

function BracketPlan({ carCount }) {
  const pools = poolSizes(carCount)
  return (
    <Text type='secondary'>
      {pools.length} pool{pools.length === 1 ? '' : 's'} ({pools.join(', ')} cars). Pools are drawn at random when the
      race starts, and each round of the bracket is drawn as soon as the round before it has results.
    </Text>
  )
}

function SwissPlan({ tournament, carCount, lanes }) {
  return (
    <Text type='secondary'>
      Round 1 is drawn when the race starts; each round after is drawn as soon as the round before it has results.
      {tournament.mode === SWISS_MODES.STRIKE_OUT
        ? ` Cars are out after ${tournament.strikes} strike${tournament.strikes === 1 ? '' : 's'}.`
        : ` At most ${swissMaxRounds(carCount)} Swiss rounds, then the top ${Math.min(lanes, carCount)} race the final.`}
    </Text>
  )
}

export default function FormatPlan({ tournament, setTournament, carCount, lanes }) {
  const props = { tournament, setTournament, carCount, lanes }
  if (tournament.type === TOURNAMENT_TYPES.CUSTOM) return null
  if (carCount < 2) return <Alert type='warning' showIcon message='Add at least 2 cars to use this format.' />

  return (
    <div className='tournament-options'>
      {tournament.type === TOURNAMENT_TYPES.ROUND_ROBIN && <RoundRobinPlan {...props} />}
      {tournament.type === TOURNAMENT_TYPES.BRACKET && <BracketPlan {...props} />}
      {tournament.type === TOURNAMENT_TYPES.SWISS && <SwissPlan {...props} />}
    </div>
  )
}
