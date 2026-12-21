import { Button, Typography } from 'antd'
import React, { useEffect } from 'react'
import HeatLanes from './HeatLanes.jsx'
import useRanking from './useRanking.js'

const { Text } = Typography

function isTypingTarget(el) {
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)
}

/**
 * Tap cars in finishing order, then submit.
 *  onSubmit(places)  places per lane (null for open lanes)
 *  onCancel          shows a Cancel button (editing a finished heat)
 *  keyboard          lane digits rank, Backspace undoes, Enter submits; enable on one entry at a time
 */
export default function RankEntry({ cars, initialPlaces, size = 'stage', submitLabel = 'Submit Results', onSubmit, onCancel, keyboard = false }) {
  const { places, implied, complete, started, toggle, undo, reset } = useRanking(cars, initialPlaces)

  useEffect(() => {
    if (!keyboard) return undefined
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return
      const lane = Number(e.key) - 1
      if (Number.isInteger(lane) && lane >= 0 && lane < cars.length) {
        e.preventDefault()
        toggle(lane)
      } else if (e.key === 'Backspace') {
        e.preventDefault()
        undo()
      } else if (e.key === 'Enter' && complete && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        onSubmit(places)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [keyboard, cars.length, toggle, undo, complete, onSubmit, places])

  return (
    <div className='rank-entry'>
      <HeatLanes cars={cars} places={places} implied={implied} size={size} onLaneClick={toggle} />
      <div className='rank-entry-footer'>
        <Text type='secondary' className='rank-entry-hint'>
          {complete
            ? 'All placed. Tap a car to change it.'
            : `Tap cars in finishing order${keyboard ? ', or type lane numbers' : ''}.`}
        </Text>
        <div className='rank-entry-actions'>
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          <Button onClick={undo} disabled={!started}>Undo</Button>
          {!onCancel && <Button onClick={reset} disabled={!started}>Reset</Button>}
          <Button type='primary' disabled={!complete} onClick={() => onSubmit(places)}>{submitLabel}</Button>
        </div>
      </div>
    </div>
  )
}
