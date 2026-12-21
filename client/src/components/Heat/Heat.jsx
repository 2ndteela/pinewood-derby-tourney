import { Button, Card, Select, Typography } from 'antd'
import React, { useCallback, useContext, useMemo, useState } from 'react'
import { LuCar } from 'react-icons/lu'
import { MdOutlineEdit } from 'react-icons/md'
import './heat.css'
import BracketContext from '../../views/Bracket/BracketContext.js'
import HeatLanes from '../HeatLanes/HeatLanes.jsx'
import RankEntry from '../HeatLanes/RankEntry.jsx'
import { placeToPoints } from '../../utilities/places.js'
import { resolveColor } from '../../utilities/colors.js'

const { Text } = Typography

function LaneEditor({ carIndices, heatIndex }) {
  const { cars, trackCount, setCarInLane } = useContext(BracketContext)
  return (
    <div>
      {Array.from({ length: trackCount }, (_, laneIdx) => (
        <div className='heat-lane-edit-row' key={`heat-${heatIndex}-lane-${laneIdx}`}>
          <Text>Lane {laneIdx + 1}</Text>
          <Select
            className='heat-lane-select'
            placeholder='Open'
            allowClear
            value={carIndices[laneIdx] ?? undefined}
            onChange={(carId) => setCarInLane(heatIndex, laneIdx, carId ?? null)}
            options={cars.map((c, idx) => ({
              label: <><span className='heat-car-option-icon'><LuCar size={16} color={resolveColor(c.color) || undefined} /></span>{`${c.number}${c.nickName ? ` ${c.nickName}` : ''}`}</>,
              value: idx,
            }))}
          />
        </div>
      ))}
    </div>
  )
}

/**
 * A heat that has not been run yet, in a Card.
 *  displayActions  shows result entry (the heat waiting for results)
 *  editableLanes   shows an edit button that swaps the lanes for car pickers
 */
export default function Heat({ carIndices = [], heatIndex = 0, title, className, size = 'compact', displayActions = false, editableLanes = true, footer }) {
  const { updateStandings, cars, trackCount } = useContext(BracketContext)
  const [editMode, setEditMode] = useState(false)
  const laneCars = useMemo(() => carIndices.map((idx) => (idx === null || idx === undefined ? null : cars?.[idx] ?? null)), [carIndices, cars])

  const submit = useCallback((places) => {
    updateStandings(places.map((p) => placeToPoints(p, trackCount)))
  }, [trackCount, updateStandings])

  const editButton = editableLanes && (
    <Button
      type={editMode ? 'link' : 'text'}
      size='small'
      aria-label={editMode ? 'Done editing lanes' : 'Edit lanes'}
      icon={editMode ? null : <MdOutlineEdit />}
      onClick={() => setEditMode((v) => !v)}
    >
      {editMode ? 'Done' : null}
    </Button>
  )

  let body
  if (editMode) body = <LaneEditor carIndices={carIndices} heatIndex={heatIndex} />
  else if (displayActions) body = <RankEntry key={carIndices.join(',')} cars={laneCars} size={size} onSubmit={submit} keyboard />
  else body = <HeatLanes cars={laneCars} size={size} />

  return (
    <Card size={size === 'compact' ? 'small' : 'default'} title={title} extra={editButton} className={className}>
      {body}
      {footer}
    </Card>
  )
}
