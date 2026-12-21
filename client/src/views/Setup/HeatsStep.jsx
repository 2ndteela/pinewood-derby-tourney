import { Button, Card, Select, Typography } from 'antd'
import React, { useContext } from 'react'
import { useOutletContext } from 'react-router-dom'
import { IoAddSharp } from 'react-icons/io5'
import { LuCar } from 'react-icons/lu'
import { MdClear } from 'react-icons/md'
import FormatPlan from '../../components/TournamentOptions/FormatPlan'
import { TOURNAMENT_TYPES } from '../../tournament'
import BracketContext from '../Bracket/BracketContext'

const { Title, Text } = Typography

const carName = (c) => `${c.number}${c.nickName ? ` ${c.nickName}` : ''}`

function CustomHeats() {
  const { cars, heats, trackCount, setCarInLane, removeHeat } = useContext(BracketContext)
  const options = cars.map((c, idx) => ({
    label: <><span className='setup-car-option-icon'><LuCar size={16} color={c.color} /></span>{carName(c)}</>,
    value: idx,
  }))

  return (
    <div className='setup-heats'>
      {heats.map((h, heatIdx) => (
        <Card size='small' title={`Heat ${heatIdx + 1}`} className='setup-heat-card' key={`heat-${heatIdx}`}>
          {Array.from({ length: trackCount }, (_, laneIdx) => (
            <div className='setup-lane-row' key={`heat-${heatIdx}-lane-${laneIdx}`}>
              <span className='lane-badge'>{laneIdx + 1}</span>
              <Select
                placeholder='Open'
                value={h.cars[laneIdx]}
                onChange={(carIdx) => setCarInLane(heatIdx, laneIdx, carIdx)}
                className='setup-lane-select'
                allowClear
                options={options}
              />
            </div>
          ))}
          <Button
            onClick={() => removeHeat(heatIdx)}
            type='text'
            shape='circle'
            size='small'
            icon={<MdClear />}
            className='setup-heat-remove'
          />
        </Card>
      ))}
    </div>
  )
}

function PreviewHeats({ heats }) {
  const { cars } = useContext(BracketContext)

  return (
    <div className='setup-heats'>
      {heats.map((h, heatIdx) => (
        <Card size='small' title={`Heat ${heatIdx + 1} · ${h.label}`} className='setup-heat-card' key={`preview-${heatIdx}`}>
          {h.cars.map((carIdx, laneIdx) => (
            <div className='setup-lane-row' key={`preview-${heatIdx}-${laneIdx}`}>
              <span className='lane-badge'>{laneIdx + 1}</span>
              {carIdx !== null && <LuCar size={16} color={cars[carIdx]?.color} />}
              <Text type={carIdx === null ? 'secondary' : undefined}>{carIdx === null ? 'Open' : carName(cars[carIdx])}</Text>
            </div>
          ))}
        </Card>
      ))}
    </div>
  )
}

export default function HeatsStep() {
  const { cars, heats, trackCount, tournament, setTournament, addEmptyHeat } = useContext(BracketContext)
  const { previewHeats } = useOutletContext()
  const isCustom = tournament.type === TOURNAMENT_TYPES.CUSTOM

  const subtitle = isCustom
    ? `${heats.length} heats · ${trackCount} lanes · built by hand`
    : previewHeats
      ? `${previewHeats.length} heats · ${trackCount} lanes · generated from the tournament settings`
      : `${trackCount} lanes · drawn round by round`

  return (
    <>
      <div className='section-header'>
        <div>
          <Title level={2} className='page-title'>Heats</Title>
          <Text className='section-subtitle'>{subtitle}</Text>
        </div>
        {isCustom && <Button onClick={() => addEmptyHeat()} size='large' icon={<IoAddSharp />}>Add Heat</Button>}
      </div>
      <div className='setup-plan'>
        <FormatPlan tournament={tournament} setTournament={setTournament} carCount={cars.length} lanes={trackCount} />
      </div>
      {isCustom && <CustomHeats />}
      {previewHeats && <PreviewHeats heats={previewHeats} />}
    </>
  )
}
