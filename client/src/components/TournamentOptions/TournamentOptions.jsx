import React from 'react'
import { Segmented, InputNumber, Typography } from 'antd'
import {
  TOURNAMENT_TYPES, TOURNAMENT_LABELS, ELIMINATION, NON_QUALIFIERS, SWISS_MODES,
} from '../../tournament'
import Field from './Field'
import './tournamentOptions.css'

const { Text } = Typography

const DESCRIPTIONS = {
  roundRobin: 'Every car runs once in every lane each round. You choose how many rounds once the cars are in.',
  bracket: 'Cars are split into pools that each run a round robin. The top half of each pool moves on to an elimination bracket where the top 2 of each heat advance.',
  swiss: 'Round 1 is drawn at random. After that, each round races cars with similar records against each other.',
  custom: 'Build the heats by hand.',
}

// Rules that don't depend on how many cars race. Count-dependent settings live in FormatPlan.
function BracketOptions({ tournament, setTournament }) {
  const double = tournament.elimination === ELIMINATION.DOUBLE

  return (
    <>
      <Field label='Elimination'>
        <Segmented
          value={tournament.elimination}
          onChange={(value) => setTournament({ elimination: value })}
          options={[{ label: 'Single', value: ELIMINATION.SINGLE }, { label: 'Double', value: ELIMINATION.DOUBLE }]}
        />
      </Field>
      {double && (
        <Field
          label='Cars that miss the cut after pools'
          hint={tournament.nonQualifiers === NON_QUALIFIERS.LOSERS
            ? 'They start in the losers bracket with one loss, so one more loss knocks them out.'
            : 'Only the top half of each pool keeps racing.'}
        >
          <Segmented
            value={tournament.nonQualifiers}
            onChange={(value) => setTournament({ nonQualifiers: value })}
            options={[{ label: 'Out', value: NON_QUALIFIERS.OUT }, { label: 'Losers bracket', value: NON_QUALIFIERS.LOSERS }]}
          />
        </Field>
      )}
    </>
  )
}

function SwissOptions({ tournament, setTournament }) {
  const strikeOut = tournament.mode === SWISS_MODES.STRIKE_OUT
  return (
    <>
      <Field label='Mode'>
        <Segmented
          value={tournament.mode}
          onChange={(value) => setTournament({ mode: value })}
          options={[{ label: 'Top Cut', value: SWISS_MODES.TOP_CUT }, { label: 'Strike-out', value: SWISS_MODES.STRIKE_OUT }]}
        />
      </Field>
      {strikeOut ? (
        <Field label='Strikes to be out' hint='Finishing in the bottom half of a heat is a strike. The last car still racing wins.'>
          <InputNumber min={1} max={5} value={tournament.strikes} onChange={(value) => setTournament({ strikes: value || 1 })} />
        </Field>
      ) : (
        <Text type='secondary'>
          Rounds continue until the leader can&apos;t be caught on points. Then the top cars race a final with
          one heat in each lane, and the most final points wins.
        </Text>
      )}
    </>
  )
}

export default function TournamentOptions({ tournament, setTournament }) {
  const props = { tournament, setTournament }

  return (
    <div className='tournament-options'>
      <Segmented
        block
        size='large'
        value={tournament.type}
        onChange={(type) => setTournament({ type })}
        options={Object.values(TOURNAMENT_TYPES).map((type) => ({ label: TOURNAMENT_LABELS[type], value: type }))}
      />
      <Text className='tournament-description'>{DESCRIPTIONS[tournament.type]}</Text>
      {tournament.type === TOURNAMENT_TYPES.BRACKET && <BracketOptions {...props} />}
      {tournament.type === TOURNAMENT_TYPES.SWISS && <SwissOptions {...props} />}
    </div>
  )
}
