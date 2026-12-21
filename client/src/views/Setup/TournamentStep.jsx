import { DatePicker, Input, Typography } from 'antd'
import dayjs from 'dayjs'
import React, { useContext } from 'react'
import Field from '../../components/TournamentOptions/Field'
import TournamentOptions from '../../components/TournamentOptions/TournamentOptions'
import BracketContext from '../Bracket/BracketContext'
import { DATE_FORMAT } from '../../utilities/dates'

const { Title, Text } = Typography

function EventDetails() {
  const { event, setEvent } = useContext(BracketContext)

  return (
    <div className='tournament-options event-details'>
      <Field label='Tournament name'>
        <Input
          size='large'
          placeholder='e.g. Pack 42 Pinewood Derby'
          maxLength={80}
          autoFocus={!event.name}
          value={event.name}
          onChange={({ target }) => setEvent({ name: target.value })}
        />
      </Field>
      <Field label='Date'>
        <DatePicker
          size='large'
          allowClear={false}
          format='ddd, MMM D, YYYY'
          value={event.date ? dayjs(event.date, DATE_FORMAT) : null}
          onChange={(d) => d && setEvent({ date: d.format(DATE_FORMAT) })}
        />
      </Field>
    </div>
  )
}

export default function TournamentStep() {
  const { tournament, setTournament } = useContext(BracketContext)

  return (
    <>
      <div className='section-header'>
        <div>
          <Title level={2} className='page-title'>Tournament</Title>
          <Text className='section-subtitle'>Name the race, then choose how heats are drawn and how the winner is decided</Text>
        </div>
      </div>
      <EventDetails />
      <TournamentOptions tournament={tournament} setTournament={setTournament} />
    </>
  )
}
