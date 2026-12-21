import React, { useEffect, useMemo } from 'react'
import { useBracketData, serializeBracket } from './useBracketData'
import { readFromLocalStorage, writeToLocalStorage } from '../../utilities/localStorage'
import { normalizeTournament } from '../../tournament'
import BracketContext from './BracketContext'

export function BracketProvider({ children }) {
  const {
    state,
    loadBracket,
    resetBracket,
    setInitialized,
    start,
    setTournament,
    setEvent,
    submitCurrentHeat,
    addCar,
    removeCar,
    editCar,
    editHeatResults,
    setTrackCount,
    setCarInLane,
    addEmptyHeat,
    removeHeat,
  } = useBracketData()

  useEffect(() => {
    if (state.initialized) return
    const savedBracket = readFromLocalStorage('bracket')
    if (savedBracket) loadBracket(savedBracket)
    else setInitialized()
  }, [state.initialized, loadBracket, setInitialized])

  // Single place the bracket is saved. Skipped until the saved copy has been loaded.
  useEffect(() => {
    if (state.initialized) writeToLocalStorage('bracket', serializeBracket(state))
  }, [state])

  const tournament = useMemo(() => normalizeTournament(state.tournament), [state.tournament])

  const value = useMemo(() => ({
    event: state.event,
    setEvent,
    currentHeatIndex: state.currentHeatIndex,
    heats: state.heats,
    cars: state.cars,
    trackCount: state.trackCount,
    started: Boolean(state.timestamp),
    tournament,
    startBracket: start,
    resetBracket,
    setTournament,
    updateStandings: submitCurrentHeat,
    addCar,
    removeCar,
    editCar,
    editHeatResults,
    setTrackCount,
    setCarInLane,
    addEmptyHeat,
    removeHeat,
  }), [
    state.event, setEvent, state.currentHeatIndex, state.heats, state.cars, state.trackCount, state.timestamp, tournament,
    start, resetBracket, setTournament, submitCurrentHeat, addCar, removeCar, editCar,
    editHeatResults, setTrackCount, setCarInLane, addEmptyHeat, removeHeat,
  ])

  return (
    <BracketContext.Provider value={value}>
      {children}
    </BracketContext.Provider>
  )
}
