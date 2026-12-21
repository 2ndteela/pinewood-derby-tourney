import { Button, Typography } from 'antd'
import './home.css'
import React, { useCallback, useContext, useMemo } from 'react'
import { PiFlagCheckeredFill } from 'react-icons/pi'
import { useNavigate } from 'react-router-dom'
import { readFromLocalStorage } from '../utilities/localStorage'
import BracketContext from './Bracket/BracketContext'
import { TOURNAMENT_LABELS, normalizeTournament } from '../tournament'

const { Title, Text } = Typography

function Home() {
  const navigate = useNavigate()
  const { resetBracket } = useContext(BracketContext)
  const saved = useMemo(() => readFromLocalStorage('bracket'), [])

  const newBracket = useCallback(() => {
    resetBracket()
    navigate('/setup')
  }, [navigate, resetBracket])

  // A started race resumes on the race view; an unfinished setup resumes on setup
  const resume = useCallback(() => navigate(saved?.timestamp ? '/bracket' : '/setup'), [navigate, saved])

  const previousBracketInfo = useMemo(() => {
    if (!saved) return null
    const type = TOURNAMENT_LABELS[normalizeTournament(saved.tournament).type]
    const started = saved.timestamp ? `started ${new Date(saved.timestamp).toISOString().slice(0, 10)}` : 'not started'
    return `${type} · ${saved.cars?.length || 0} cars · ${started}`
  }, [saved])

  return (
    <div className='home-page'>
      <div className='home-card'>
        <div className='home-flag'>
          <PiFlagCheckeredFill size={96} />
        </div>
        <Title level={1} className='home-title'>Pinewood Derby Manager</Title>
        <div className='home-actions'>
          <Button onClick={newBracket} size='large' type='primary' block>Set Up a New Bracket</Button>
          <Button onClick={resume} size='large' block disabled={!previousBracketInfo}>Resume Bracket</Button>
          {previousBracketInfo && <Text className='home-previous'>Last bracket: {previousBracketInfo}</Text>}
        </div>
      </div>
    </div>
  )
}

export default Home
