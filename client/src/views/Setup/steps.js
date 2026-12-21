// Setup is three steps, each its own route under /setup.
export const SETUP_STEPS = [
  { key: 'tournament', title: 'Tournament' },
  { key: 'competitors', title: 'Competitors' },
  { key: 'heats', title: 'Heats' },
]

export const setupPath = (key) => `/setup/${key}`
