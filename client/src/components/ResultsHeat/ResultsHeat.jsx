import { Button, Card, Popover, Radio, Typography } from 'antd'
import React, { useCallback, useContext, useMemo, useState } from 'react'
import { FaCar } from 'react-icons/fa'
import { IoAddSharp } from 'react-icons/io5'
import { MdOutlineEdit } from 'react-icons/md'
import BracketContext from '../../views/Bracket/BracketContext.js'
import { colorClassByHex, isDarkColor } from '../../utilities/colors.js'
import './ResultsHeat.css'

const { Title } = Typography

const positionValueMap = {
  1: '4th',
  2: '3rd',
  3: '2nd',
  4: '1st'
}

const positionOptions = [
  { label: '1st', value: 4 },
  { label: '2nd', value: 3 },
  { label: '3rd', value: 2 },
  { label: '4th', value: 1 }
]

export default function ResultsHeat({ heat, heatIndex, title, className, style, editable = false, carHighlightIndex = -1 }) {
  const { cars, editHeatResults } = useContext(BracketContext)
  const [isEditing, setIsEditing] = useState(false)
  const [positions, setPositions] = useState([])
  const carData = useMemo(() => heat.cars?.map((idx) => cars?.[idx]), [heat.cars, cars])


  const startEditing = useCallback(() => {
    setPositions(heat.results || [])
    setIsEditing(true)
  }, [heat.results])

  const cancelEditing = useCallback(() => {
    setIsEditing(false)
    setPositions([])
  }, [])

  const saveResults = useCallback(() => {
    editHeatResults(heatIndex, positions)
    setIsEditing(false)
  }, [editHeatResults, heatIndex, positions])

  const editButton = editable && !isEditing && (
    <Button type='text' size='small' aria-label='Edit results' onClick={startEditing} icon={<MdOutlineEdit />} />
  )

  return (
    <Card size='small' title={title} extra={editButton} className={className} style={style}>
    <div className='results-heat-root'>
      <div className='results-heat-container'>
        {carData?.map((c, idx) => {
          const result = heat.results?.[idx]
          const position = result ? positionValueMap[result] : null
          const colorClass = colorClassByHex[c?.color?.toLowerCase?.()] || 'heat-car-number-color-default'
          const myPosition = positions[idx] > 0 ? positionValueMap[positions[idx]] : null

          return (
            <div key={`car-${c?.number}-${idx}`} className={`results-heat-car-column ${carHighlightIndex > -1 && heat.cars[idx] === carHighlightIndex ? 'highlight-car' : ''}`}>
              {c?.number && (
                <div
                  className={`results-heat-car-number ${colorClass} ${isDarkColor(c.color) ? 'heat-car-number-dark' : 'heat-car-number-light'}`}
                >{c.number}</div>)
              }
              <div className='car-nickname' >{c?.nickName}</div>
              <div className='results-heat-lane-text'>{idx + 1}</div>
              {isEditing ? (
                <Popover
                  trigger='click'
                  content={
                    <Radio.Group
                      optionType='button'
                      buttonStyle='solid'
                      value={positions[idx]}
                      options={positionOptions}
                      onChange={({ target }) => setPositions((v) => v.map((positionValue, i) => i === idx ? target.value : positionValue))}
                    />
                  }>
                  <Button icon={!positions[idx] && <IoAddSharp />}>{myPosition}</Button>
                </Popover>
              ) : <Title level={5} className='results-heat-position-title'>{position}</Title>}
            </div>
          )
        })}
      </div>
      {isEditing && (
        <div className='results-heat-actions'>
          <span className='results-heat-action-spacing'>
            <Button onClick={cancelEditing}>Cancel</Button>
          </span>
          <Button type='primary' onClick={saveResults}>Save</Button>
        </div>
      )}
    </div>
    </Card>
  )
}
