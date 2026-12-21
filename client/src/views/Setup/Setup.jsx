import { Button, Steps, Tooltip } from 'antd'
import React, { useCallback, useContext, useMemo } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { PiFlagCheckeredFill } from 'react-icons/pi'
import { IoArrowBack, IoArrowForward } from 'react-icons/io5'
import { TOURNAMENT_TYPES, TOURNAMENT_LABELS, generateInitialHeats } from '../../tournament'
import BracketContext from '../Bracket/BracketContext'
import { SETUP_STEPS, setupPath } from './steps'
import './setup.css'

// Layout for the setup steps: stepper on top, the step's page, then Back / Next or Start Race.
function Setup() {
  const { cars, heats, trackCount, tournament, startBracket } = useContext(BracketContext)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const current = Math.max(0, SETUP_STEPS.findIndex((s) => pathname.startsWith(setupPath(s.key))))
  const isLast = current === SETUP_STEPS.length - 1
  const isCustom = tournament.type === TOURNAMENT_TYPES.CUSTOM
  const enoughCars = isCustom || cars.length >= 2

  // Round robin is fully known up front, so the Heats step can preview it
  const previewHeats = useMemo(
    () => (tournament.type === TOURNAMENT_TYPES.ROUND_ROBIN && cars.length >= 2 ? generateInitialHeats(tournament, cars.length, trackCount) : null),
    [tournament, cars.length, trackCount],
  )

  const heatsSummary = isCustom
    ? `${heats.length} heat${heats.length === 1 ? '' : 's'}`
    : previewHeats ? `${previewHeats.length} heats` : enoughCars ? 'Drawn each round' : null

  const items = SETUP_STEPS.map((step, idx) => ({
    title: step.title,
    content: [TOURNAMENT_LABELS[tournament.type], `${cars.length} car${cars.length === 1 ? '' : 's'}`, heatsSummary][idx],
    disabled: step.key === 'heats' && !enoughCars,
  }))

  const goTo = useCallback((idx) => navigate(setupPath(SETUP_STEPS[idx].key)), [navigate])

  const start = useCallback(() => {
    startBracket()
    navigate('/bracket')
  }, [navigate, startBracket])

  const nextBlocked = SETUP_STEPS[current + 1]?.key === 'heats' && !enoughCars

  return (
    <div id="setup-page">
      <div id="setup-content">
        <Steps className='setup-steps' current={current} items={items} onChange={goTo} />
        <Outlet context={{ previewHeats }} />
        <div className='setup-footer'>
          <Button size='large' icon={<IoArrowBack />} onClick={() => goTo(current - 1)} disabled={current === 0}>Back</Button>
          {isLast ? (
            <Button onClick={start} disabled={!enoughCars} type='primary' size='large' icon={<PiFlagCheckeredFill />}>Start Race</Button>
          ) : (
            <Tooltip title={nextBlocked ? 'Add at least 2 cars to continue' : null}>
              <Button type='primary' size='large' icon={<IoArrowForward />} iconPlacement='end' onClick={() => goTo(current + 1)} disabled={nextBlocked}>
                Next: {SETUP_STEPS[current + 1].title}
              </Button>
            </Tooltip>
          )}
        </div>
      </div>
    </div>
  )
}

export default Setup
