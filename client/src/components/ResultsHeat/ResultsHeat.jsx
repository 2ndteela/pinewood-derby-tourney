import { Button, Card } from 'antd'
import React, { useCallback, useContext, useMemo, useState } from 'react'
import { MdOutlineEdit } from 'react-icons/md'
import BracketContext from '../../views/Bracket/BracketContext.js'
import HeatLanes from '../HeatLanes/HeatLanes.jsx'
import RankEntry from '../HeatLanes/RankEntry.jsx'
import { placeToPoints, pointsToPlace } from '../../utilities/places.js'

// A finished heat, in a Card. `editable` adds an edit button that reopens result entry.
export default function ResultsHeat({ heat, heatIndex, title, className, style, editable = false, carHighlightIndex = -1 }) {
  const { cars, trackCount, editHeatResults } = useContext(BracketContext)
  const [isEditing, setIsEditing] = useState(false)
  const laneCars = useMemo(() => (heat.cars || []).map((idx) => (idx === null || idx === undefined ? null : cars?.[idx] ?? null)), [heat.cars, cars])
  const places = useMemo(() => laneCars.map((_, lane) => pointsToPlace(heat.results?.[lane], trackCount)), [laneCars, heat.results, trackCount])

  const save = useCallback((newPlaces) => {
    editHeatResults(heatIndex, newPlaces.map((p) => placeToPoints(p, trackCount)))
    setIsEditing(false)
  }, [editHeatResults, heatIndex, trackCount])

  const editButton = editable && !isEditing && (
    <Button type='text' size='small' aria-label='Edit results' onClick={() => setIsEditing(true)} icon={<MdOutlineEdit />} />
  )

  return (
    <Card size='small' title={title} extra={editButton} className={className} style={style}>
      {isEditing ? (
        <RankEntry cars={laneCars} initialPlaces={places} size='compact' submitLabel='Save' onSubmit={save} onCancel={() => setIsEditing(false)} />
      ) : (
        <HeatLanes cars={laneCars} places={places} size='compact' highlightCarId={carHighlightIndex > -1 ? cars?.[carHighlightIndex]?.id : undefined} />
      )}
    </Card>
  )
}
