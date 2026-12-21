import { useReducer, useCallback } from 'react'
import {
  DEFAULT_TOURNAMENT, TOURNAMENT_TYPES, normalizeTournament, isDynamic,
  generateInitialHeats, generateNextHeats,
} from '../../tournament'
import dayjs from 'dayjs'
import { DATE_FORMAT, todayIso } from '../../utilities/dates'

const ACTIONS = {
  LOAD_BRACKET: 'LOAD_BRACKET',
  RESET: 'RESET',
  SET_INITIALIZED: 'SET_INITIALIZED',
  START: 'START',
  SET_TOURNAMENT: 'SET_TOURNAMENT',
  SET_EVENT: 'SET_EVENT',
  SUBMIT_CURRENT_HEAT: 'SUBMIT_CURRENT_HEAT',
  ADD_CAR: 'ADD_CAR',
  EDIT_CAR: 'EDIT_CAR',
  REMOVE_CAR: 'REMOVE_CAR',
  EDIT_HEAT_RESULTS: 'EDIT_HEAT_RESULTS',
  SET_TRACK_COUNT: 'SET_TRACK_COUNT',
  SET_CAR_IN_LANE: 'SET_CAR_IN_LANE',
  ADD_EMPTY_HEAT: 'ADD_EMPTY_HEAT',
  REMOVE_HEAT: 'REMOVE_HEAT',
}

// Hand-built 12-car chart used by Custom mode
const defaultHeats = [
  [1, 2, 3, 6], [4, 5, 7, 11], [8, 9, 10, 1], [11, 12, 2, 6], [3, 4, 5, 8], [6, 7, 9, 1],
  [10, 11, 12, 3], [1, 2, 4, 8], [5, 6, 7, 10], [8, 9, 11, 3], [12, 1, 2, 5], [3, 4, 6, 10],
  [7, 8, 9, 12], [10, 11, 1, 5], [2, 3, 4, 7], [5, 6, 8, 12], [9, 10, 11, 2], [12, 1, 3, 7],
  [4, 5, 6, 9], [7, 8, 10, 2], [11, 12, 1, 4], [2, 3, 5, 9], [6, 7, 8, 11], [9, 10, 12, 4],
].map((h) => ({ cars: h.map((v) => v - 1), results: [] }))

const defaultCars = Array.from({ length: 12 }).map((_, idx) => ({
  nickName: '',
  id: idx,
  number: idx + 1,
  color: '#000000',
  division: 'competitor',
}))

// Name and calendar day of the race; the date defaults to today.
function newEvent() {
  return { name: '', date: todayIso() }
}

const initialState = {
  event: newEvent(),
  cars: defaultCars,
  heats: defaultHeats,
  currentHeatIndex: 0,
  timestamp: null,
  trackCount: 4,
  highestId: 12,
  tournament: DEFAULT_TOURNAMENT,
  initialized: false,
}

export function serializeBracket(state) {
  const { event, cars, heats, currentHeatIndex, timestamp, trackCount, highestId, tournament } = state
  return { event, cars, heats, currentHeatIndex, timestamp, trackCount, numberOfTracks: trackCount, highestId, tournament }
}

function emptyHeat(trackCount) {
  return { cars: Array(trackCount).fill(null), results: [] }
}

// Custom mode keeps at least one heat per car, as the original setup did
function padCustomHeats(heats, carCount, trackCount) {
  if (heats.length >= carCount) return heats
  return [...heats, ...Array.from({ length: carCount - heats.length }, () => emptyHeat(trackCount))]
}

// Once every heat has results, Bracket and Swiss build their next round.
function withNextRound(state) {
  const tournament = normalizeTournament(state.tournament)
  if (!isDynamic(tournament) || state.currentHeatIndex < state.heats.length) return state
  const next = generateNextHeats(tournament, state.heats, state.cars.length, state.trackCount)
  return next.length ? { ...state, heats: [...state.heats, ...next] } : state
}

function bracketReducer(state, action) {
  switch (action.type) {
    case ACTIONS.LOAD_BRACKET: {
      const saved = action.payload
      return {
        ...state,
        event: {
          name: saved.event?.name || '',
          // Saves from before events had a date use the day the race started
          date: saved.event?.date || (saved.timestamp ? dayjs(saved.timestamp).format(DATE_FORMAT) : todayIso()),
        },
        cars: saved.cars || [],
        heats: saved.heats || [],
        timestamp: saved.timestamp,
        currentHeatIndex: saved.currentHeatIndex || 0,
        trackCount: saved.trackCount || saved.numberOfTracks || state.trackCount,
        highestId: saved.highestId || state.highestId,
        tournament: normalizeTournament(saved.tournament),
        initialized: true,
      }
    }

    case ACTIONS.RESET:
      return { ...initialState, event: newEvent(), initialized: true }

    case ACTIONS.SET_INITIALIZED:
      return { ...state, initialized: true }

    case ACTIONS.SET_TOURNAMENT:
      return { ...state, tournament: { ...normalizeTournament(state.tournament), ...action.payload } }

    case ACTIONS.SET_EVENT:
      return { ...state, event: { ...state.event, ...action.payload } }

    case ACTIONS.START: {
      const tournament = normalizeTournament(state.tournament)
      const generated = generateInitialHeats(tournament, state.cars.length, state.trackCount)
      const heats = (generated || state.heats).map((h) => ({ ...h, results: [] }))
      return { ...state, heats, currentHeatIndex: 0, timestamp: Date.now() }
    }

    case ACTIONS.SUBMIT_CURRENT_HEAT:
      return withNextRound({
        ...state,
        heats: state.heats.map((h, idx) => (idx === state.currentHeatIndex ? { ...h, results: action.payload } : h)),
        currentHeatIndex: state.currentHeatIndex + 1,
      })

    case ACTIONS.EDIT_HEAT_RESULTS:
      return {
        ...state,
        heats: state.heats.map((h, idx) => (idx === action.payload.heatIndex ? { ...h, results: action.payload.results } : h)),
      }

    case ACTIONS.ADD_CAR: {
      const newCar = {
        id: state.highestId,
        nickName: '',
        number: state.highestId + 1,
        color: '#000000',
        division: 'competitor',
        ...(action.payload || {}),
      }
      const cars = [newCar, ...state.cars]
      const isCustom = normalizeTournament(state.tournament).type === TOURNAMENT_TYPES.CUSTOM
      return {
        ...state,
        cars,
        heats: isCustom && !state.timestamp ? padCustomHeats(state.heats, cars.length, state.trackCount) : state.heats,
        highestId: state.highestId + 1,
      }
    }

    case ACTIONS.EDIT_CAR:
      return { ...state, cars: state.cars.map((c, idx) => (idx !== action.payload.idx ? c : action.payload.carData)) }

    case ACTIONS.REMOVE_CAR: {
      // Heats point at cars by index: clear the removed car's lanes and shift later indices down
      const removedIdx = state.cars.findIndex((car) => car.id === action.payload)
      if (removedIdx === -1) return state
      const heats = state.heats.map((heat) => ({
        ...heat,
        cars: heat.cars.map((c) => {
          if (c === null || c === undefined || c === removedIdx) return null
          return c > removedIdx ? c - 1 : c
        }),
      }))
      return { ...state, cars: state.cars.filter((_, idx) => idx !== removedIdx), heats }
    }

    case ACTIONS.SET_TRACK_COUNT: {
      const trackCount = action.payload
      const heats = state.heats.map((heat) => {
        const cars = heat.cars.slice(0, trackCount)
        while (cars.length < trackCount) cars.push(null)
        return { ...heat, cars }
      })
      return { ...state, trackCount, heats }
    }

    case ACTIONS.SET_CAR_IN_LANE: {
      const { heatIndex, laneIndex, carId } = action.payload
      return {
        ...state,
        heats: state.heats.map((heat, idx) => {
          if (idx !== heatIndex) return heat
          const cars = [...heat.cars]
          cars[laneIndex] = carId ?? null
          return { ...heat, cars }
        }),
      }
    }

    case ACTIONS.ADD_EMPTY_HEAT:
      return { ...state, heats: [...state.heats, emptyHeat(state.trackCount)] }

    case ACTIONS.REMOVE_HEAT:
      return {
        ...state,
        heats: state.heats.filter((_, idx) => idx !== action.payload),
        currentHeatIndex: action.payload < state.currentHeatIndex ? state.currentHeatIndex - 1 : state.currentHeatIndex,
      }

    default:
      return state
  }
}

export function useBracketData() {
  const [state, dispatch] = useReducer(bracketReducer, initialState)

  const loadBracket = useCallback((data) => dispatch({ type: ACTIONS.LOAD_BRACKET, payload: data }), [])
  const resetBracket = useCallback(() => dispatch({ type: ACTIONS.RESET }), [])
  const setInitialized = useCallback(() => dispatch({ type: ACTIONS.SET_INITIALIZED }), [])
  const start = useCallback(() => dispatch({ type: ACTIONS.START }), [])
  const setTournament = useCallback((patch) => dispatch({ type: ACTIONS.SET_TOURNAMENT, payload: patch }), [])
  const setEvent = useCallback((patch) => dispatch({ type: ACTIONS.SET_EVENT, payload: patch }), [])
  const submitCurrentHeat = useCallback((results) => dispatch({ type: ACTIONS.SUBMIT_CURRENT_HEAT, payload: results }), [])
  const addCar = useCallback((data = null) => dispatch({ type: ACTIONS.ADD_CAR, payload: data }), [])
  const removeCar = useCallback((carId) => dispatch({ type: ACTIONS.REMOVE_CAR, payload: carId }), [])
  const editCar = useCallback((idx, carData) => dispatch({ type: ACTIONS.EDIT_CAR, payload: { idx, carData } }), [])
  const editHeatResults = useCallback((heatIndex, results) => dispatch({ type: ACTIONS.EDIT_HEAT_RESULTS, payload: { heatIndex, results } }), [])
  const setTrackCount = useCallback((value) => dispatch({ type: ACTIONS.SET_TRACK_COUNT, payload: value }), [])
  const setCarInLane = useCallback((heatIndex, laneIndex, carId) => dispatch({ type: ACTIONS.SET_CAR_IN_LANE, payload: { heatIndex, laneIndex, carId } }), [])
  const addEmptyHeat = useCallback(() => dispatch({ type: ACTIONS.ADD_EMPTY_HEAT }), [])
  const removeHeat = useCallback((idx) => dispatch({ type: ACTIONS.REMOVE_HEAT, payload: idx }), [])

  return {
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
  }
}
