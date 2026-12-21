import { useCallback, useMemo, useState } from 'react'

function orderFromPlaces(places = []) {
  return places
    .map((place, lane) => ({ place, lane }))
    .filter(({ place }) => place > 0)
    .sort((a, b) => a.place - b.place)
    .map(({ lane }) => lane)
}

// Result entry by tapping lanes in finishing order. The last unplaced car is filled in automatically.
export default function useRanking(cars, initialPlaces) {
  const occupied = useMemo(() => cars.map((c, lane) => (c !== null && c !== undefined ? lane : null)).filter((l) => l !== null), [cars])
  const [order, setOrder] = useState(() => {
    const initial = orderFromPlaces(initialPlaces)
    // A completed heat's last place was implied when entered; keep it implied when editing
    return initial.length === occupied.length && initial.length > 1 ? initial.slice(0, -1) : initial
  })

  const remaining = occupied.filter((lane) => !order.includes(lane))
  const implied = remaining.length === 1 && occupied.length > 1 ? remaining[0] : null
  const fullOrder = implied === null ? order : [...order, implied]

  const places = cars.map((_, lane) => {
    const idx = fullOrder.indexOf(lane)
    return idx === -1 ? null : idx + 1
  })

  const toggle = useCallback((lane) => {
    if (!occupied.includes(lane)) return
    setOrder((o) => {
      if (o.includes(lane)) return o.filter((l) => l !== lane)
      // Tapping the implied car confirms it as next, which is the same order
      return [...o, lane]
    })
  }, [occupied])

  const undo = useCallback(() => setOrder((o) => o.slice(0, -1)), [])
  const reset = useCallback(() => setOrder([]), [])

  return {
    places,
    implied,
    complete: occupied.length > 0 && fullOrder.length === occupied.length,
    started: order.length > 0,
    toggle,
    undo,
    reset,
  }
}
