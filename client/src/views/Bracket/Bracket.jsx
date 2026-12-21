import { Layout, Typography, Button, Segmented, Tag } from 'antd'
import React, { useState, useMemo, useContext } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuTrophy } from 'react-icons/lu'
import { isDynamic, TOURNAMENT_LABELS } from '../../tournament'
import './bracket.css'
import BracketContext from './BracketContext.js'
import Results from '../Results/Results.jsx'
import Heat from '../../components/Heat/Heat.jsx'
import ResultsHeat from '../../components/ResultsHeat/ResultsHeat.jsx'

const { Sider, Content } = Layout
const { Title, Text } = Typography

export default function Bracket() {
  const { currentHeatIndex, heats, addEmptyHeat, tournament } = useContext(BracketContext)
  const navigate = useNavigate()
  const dynamic = isDynamic(tournament)
  const finished = currentHeatIndex >= heats.length
  const lastHeat = heats[heats.length - 1]
  const title = (heat, number) => `Heat ${number}${heat?.label ? ` · ${heat.label}` : ''}`
  // In Bracket and Swiss, earlier rounds already decided who raced next, so only the latest round can be corrected
  const canEdit = (heat) => !dynamic || (heat.stage === lastHeat?.stage && heat.round === lastHeat?.round)
  const currentHeat = useMemo(() => heats?.[currentHeatIndex] || {}, [currentHeatIndex, heats])
  const nextHeat = useMemo(() => heats?.[currentHeatIndex + 1] || null, [currentHeatIndex, heats])
  const otherHeats = useMemo(() => heats.slice(currentHeatIndex + 2), [currentHeatIndex, heats])
  const completedHeats = useMemo(() => heats.slice(0, currentHeatIndex).reverse(), [currentHeatIndex, heats])
  const [rawResults, setRawResults] = useState(false)

  return (
    <Layout>
      <Sider width="25%" className='bracket-sider'>
        <Title level={5} className='bracket-section-title'>{TOURNAMENT_LABELS[tournament.type]} · Completed Heats</Title>
        {completedHeats.length === 0 && <Text type='secondary'>Results will appear here as heats finish.</Text>}
        {completedHeats.map((h, idx) => {
          const actualHeatIndex = currentHeatIndex - idx - 1
          return (
            <ResultsHeat
              key={`completed-${currentHeatIndex - idx}`}
              title={title(h, currentHeatIndex - idx)}
              className='margin-bottom-12'
              heat={h}
              heatIndex={actualHeatIndex}
              editable={canEdit(h)}
            />
          )
        })}
      </Sider>
      <Layout>
        <Content className='bracket-stage'>
          {nextHeat && <div>
            <Title level={5} className='bracket-section-title'>Current Heat <Tag className='bracket-tag'>On track</Tag></Title>
            <Heat
              key={`on-track-${currentHeatIndex + 1}`}
              title={title(nextHeat, currentHeatIndex + 2)}
              className='bracket-heat-card'
              size='stage'
              carIndices={nextHeat.cars}
              heatIndex={currentHeatIndex + 1}
              footer={<Text type='secondary' className='bracket-heat-note'>Enter results for the last heat to advance.</Text>}
            />
          </div>}
          {!finished ? (
            <div>
              <Title level={5} className='bracket-section-title'>Last Heat <Tag color='blue' className='bracket-tag'>Needs results</Tag></Title>
              <Heat
                key={`results-${currentHeatIndex}`}
                title={title(currentHeat, currentHeatIndex + 1)}
                className='bracket-heat-card bracket-heat-card-active'
                size='stage'
                carIndices={currentHeat.cars}
                heatIndex={currentHeatIndex}
                displayActions
              />
            </div>
          ) : (
            <div className='bracket-finished'>
              <LuTrophy size={48} />
              <Title level={3} className='page-title'>All heats are done</Title>
              <Text type='secondary'>{dynamic ? 'The tournament has a winner.' : 'Every scheduled heat has results.'}</Text>
              <Button type='primary' size='large' onClick={() => navigate('/results')}>See Results</Button>
            </div>
          )}
        </Content>
        <Content className='bracket-upcoming'>
          <div className='upcoming-header' >
            <Title level={5} className='bracket-section-title'>{rawResults ? 'Standings' : `Upcoming Heats (${otherHeats.length})`}</Title>
            <div className='upcoming-actions'>
              <Segmented
                value={rawResults ? 'standings' : 'upcoming'}
                onChange={(v) => setRawResults(v === 'standings')}
                options={[{ label: 'Upcoming', value: 'upcoming' }, { label: 'Standings', value: 'standings' }]}
              />
              {!dynamic && <Button onClick={() => addEmptyHeat()}>Add Heat</Button>}
            </div>
          </div>
          {!rawResults ? (<div className='upcoming-heats-list' >
            {dynamic && !finished && otherHeats.length === 0 && (
              <Text type='secondary'>The next round is drawn as soon as every heat in this round has results.</Text>
            )}
            {otherHeats.map((h, idx) => (
              <Heat
                key={`upcoming-${currentHeatIndex + 2 + idx}`}
                title={title(h, currentHeatIndex + 3 + idx)}
                className='upcoming-heat-card'
                carIndices={h.cars}
                heatIndex={currentHeatIndex + 2 + idx}
              />
            ))}
          </div>) : <div className='raw-results-container' ><Results /></div>}
        </Content>
      </Layout>
    </Layout >
  )
}

