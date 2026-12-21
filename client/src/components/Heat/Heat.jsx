import { Button, Popover, Radio, Select, Typography } from 'antd'
import React, { useCallback, useContext, useMemo, useState } from 'react'
import { IoAddSharp } from 'react-icons/io5'
import { LuCar } from 'react-icons/lu'
import { MdOutlineEdit } from 'react-icons/md'
import './heat.css'
import BracketContext from '../../views/Bracket/BracketContext.js'
import CarWithNumber from '../CarWithNumber/CarWithNumber.jsx'

const { Text } = Typography

const positionValueMap = {
  1: '4th',
  2: '3rd',
  3: '2nd',
  4: '1st',
}

const POSITION_OPTIONS = [
  { label: '1st', value: 4 },
  { label: '2nd', value: 3 },
  { label: '3rd', value: 2 },
  { label: '4th', value: 1 },
]

function CarColumn({ car, positions, setPositions, carCount, displayActions = false }) {
  const positionValue = positions[car.idx]
  const myPosition = positionValue > 0 ? positionValueMap[positionValue] : null

  const updatePositions = useCallback(({ target }) => {
    setPositions((v) => v.map((position, idx) => idx === car.idx ? target.value : position))
  }, [car.idx, setPositions])

  const laneOccupied = car?.number

  return (
    <div className='heat-car-column'>
      {laneOccupied ? <CarWithNumber car={car} /> : <div className='heat-open-lane'>Open</div>}
      <div className='heat-nickname'>{car.nickName}</div>
      <div className='heat-lane-text'>{car.idx + 1}</div>
      {laneOccupied && <Popover
        trigger='click'
        content={
          <Radio.Group
            optionType='button'
            buttonStyle='solid'
            value={positionValue}
            options={POSITION_OPTIONS.slice(0, carCount).map((o) => ({ ...o, disabled: positions.includes(o.value) && positionValue !== o.value }))}
            onChange={updatePositions}
          />
        }>
        {displayActions && <Button icon={!myPosition && <IoAddSharp />}>{myPosition}</Button>}
      </Popover>}
    </div>
  )
}

export default function Heat({ carIndices, displayActions = false, heatIndex = 0 }) {
  const { updateStandings, cars, trackCount, setCarInLane } = useContext(BracketContext)
  const defaultPositions = useMemo(() => Array(trackCount).fill(-1), [trackCount])
  const [positions, setPositions] = useState(defaultPositions)
  const carData = useMemo(() => carIndices?.map((idx) => cars?.[idx]), [carIndices, cars])
  const [editMode, setEditMode] = useState(false)
  const occupiedLanes = useMemo(() => (carIndices || []).map((c, lane) => (c !== null && c !== undefined ? lane : null)).filter((l) => l !== null), [carIndices])
  const allPlaced = occupiedLanes.length > 0 && occupiedLanes.every((lane) => positions[lane] > 0)

  const submit = useCallback(() => {
    // Open lanes score 0
    updateStandings(positions.map((p) => (p > 0 ? p : 0)))
    setPositions(defaultPositions)
  }, [defaultPositions, positions, updateStandings])

  return (
    <div className='heat-root'>
      {!editMode ? <div className='heat-main-container'>
        {carData?.map((c, idx) => <CarColumn key={`car-${c?.number}-${idx}`} {...{ car: { ...c, idx }, positions, setPositions, displayActions, carCount: occupiedLanes.length }} />)}
      </div> : <div>
        {Array.from({ length: trackCount }, (_, i) => i + 1).map((laneId, laneIdx) => (
          <div className='heat-lane-row' key={`heat-${heatIndex}-lane-${laneIdx}`} >
            <Text>Lane {laneId}</Text>
            <Select
              className='heat-lane-select'
              placeholder='Open'
              value={carIndices[laneIdx]}
              onChange={(carId) => setCarInLane(heatIndex, laneIdx, carId)}
              options={cars.map((c, idx) => (
                {
                  label: <><span className='heat-car-option-icon'> <LuCar size={16} color={c.color} /> </span> {`${c.number}${c.nickName ? ` ${c.nickName}` : ''}`}</>,
                  value: idx
                }
              ))}
            />
          </div>
        ))}
      </div>}
      {
        displayActions && (
          <div className='heat-main-actions'>
            <span className='heat-action-spacing'>
              <Button onClick={() => setPositions(defaultPositions)}>Reset</Button>
            </span>
            <Button disabled={!allPlaced} type='primary' onClick={submit}>Submit Results</Button>
          </div>
        )
      }
      <Button className='top-right-button' icon={<MdOutlineEdit />} onClick={() => setEditMode((v) => !v)} type='text' />
    </div>
  )
}
