import { Typography } from 'antd'
import React, { useContext } from 'react'
import TournamentOptions from '../../components/TournamentOptions/TournamentOptions'
import BracketContext from '../Bracket/BracketContext'

const { Title, Text } = Typography

export default function TournamentStep() {
  const { tournament, setTournament } = useContext(BracketContext)

  return (
    <>
      <div className='section-header'>
        <div>
          <Title level={2} className='page-title'>Tournament</Title>
          <Text className='section-subtitle'>How heats are drawn and how the winner is decided</Text>
        </div>
      </div>
      <TournamentOptions tournament={tournament} setTournament={setTournament} />
    </>
  )
}
