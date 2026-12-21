import React from 'react'
import { GiRaceCar } from 'react-icons/gi'
import { resolveColor } from '../../utilities/colors.js'
import { ordinal } from '../../utilities/places.js'
import './HeatLanes.css'

// Side view facing right, so cars look like they're heading down the lane
export function CarChip({ car }) {
  const color = resolveColor(car?.color) || 'var(--ink)'
  return (
    <span className='car-chip' style={{ '--car-color': color }}>
      <GiRaceCar className='car-chip-icon' aria-hidden />
    </span>
  )
}

export function PlacePill({ place, implied = false }) {
  if (!place) return <span className='place-pill place-pill-empty' />
  const tier = place <= 3 ? `place-pill-${place}` : 'place-pill-other'
  return <span className={`place-pill ${tier} ${implied ? 'place-pill-implied' : ''}`}>{ordinal(place)}</span>
}

/**
 * One heat drawn as the track: a row per lane, top to bottom.
 *  cars:       car object (or null for an open lane) per lane
 *  places:     finishing place (or null) per lane
 *  implied:    lane whose place was filled in automatically (shown dimmer)
 *  size:       'compact' | 'stage' | 'display'
 *  onLaneClick makes occupied rows clickable (result entry)
 *  highlightCarId outlines one car's row (results page)
 */
export default function HeatLanes({ cars = [], places = [], implied = null, size = 'compact', onLaneClick, highlightCarId }) {
  const interactive = typeof onLaneClick === 'function'

  return (
    <ol className={`heat-lanes heat-lanes-${size} ${interactive ? 'heat-lanes-interactive' : ''}`}>
      {cars.map((car, lane) => {
        const place = places[lane] || null
        const occupied = car !== null && car !== undefined
        const classes = [
          'heat-lane',
          occupied ? '' : 'heat-lane-open',
          place === 1 ? 'heat-lane-winner' : '',
          place ? 'heat-lane-placed' : '',
          occupied && highlightCarId !== undefined && car.id === highlightCarId ? 'heat-lane-highlight' : '',
        ].filter(Boolean).join(' ')
        const Row = interactive && occupied ? 'button' : 'div'

        return (
          <li key={lane} className={classes} style={{ '--car-color': occupied ? resolveColor(car.color) || 'var(--ink)' : 'transparent' }}>
            <Row
              className='heat-lane-row'
              {...(Row === 'button' ? { type: 'button', onClick: () => onLaneClick(lane), 'aria-pressed': Boolean(place) } : {})}
            >
              <span className='heat-lane-number' aria-label={`Lane ${lane + 1}`}>{lane + 1}</span>
              {occupied ? (
                <span className='heat-lane-car'>
                  <CarChip car={car} />
                  <span className='heat-lane-name'>{car.nickName || `Car ${car.number}`}</span>
                </span>
              ) : (
                <span className='heat-lane-car heat-lane-open-text'>Open lane</span>
              )}
              {occupied && (place || interactive) && <PlacePill place={place} implied={lane === implied} />}
            </Row>
          </li>
        )
      })}
    </ol>
  )
}
