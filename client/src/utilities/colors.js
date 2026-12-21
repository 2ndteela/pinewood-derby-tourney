// Picker palette: one family per column, 5 shades from lightest to darkest.
const SHADE_NAMES = ['Pale', 'Light', '', 'Dark', 'Deep']

export const COLOR_FAMILIES = [
  { name: 'Red', shades: ['#FFCCCC', '#FF6666', '#FF0000', '#B30000', '#660000'] },
  { name: 'Orange', shades: ['#FFD9B3', '#FFA64D', '#FF6600', '#B34700', '#662900'] },
  { name: 'Yellow', shades: ['#FFF5B3', '#FFE14D', '#FFD700', '#B8960B', '#6B5600'] },
  { name: 'Green', shades: ['#C2F0C2', '#5CD65C', '#00B300', '#007A00', '#004400'] },
  { name: 'Teal', shades: ['#B3F0EB', '#4DD9CC', '#00A396', '#007068', '#003D38'] },
  { name: 'Blue', shades: ['#CCE6FF', '#66B3FF', '#0080FF', '#0052A3', '#002966'] },
  { name: 'Purple', shades: ['#E6CCFF', '#B366FF', '#8000FF', '#5500AA', '#2E005C'] },
  { name: 'Pink', shades: ['#FFCCEB', '#FF66C2', '#FF0099', '#B3006B', '#66003D'] },
  { name: 'Brown', shades: ['#EAD9C6', '#C9A27E', '#8B5A2B', '#5E3A1A', '#3B220D'] },
  { name: 'Gray', shades: ['#FFFFFF', '#C8C8C8', '#808080', '#404040', '#000000'], names: ['White', 'Light Gray', 'Gray', 'Dark Gray', 'Black'] },
].map((family) => ({
  name: family.name,
  shades: family.shades.map((value, i) => ({
    value,
    label: family.names?.[i] || [SHADE_NAMES[i], family.name].filter(Boolean).join(' '),
  })),
}))

// Colors from last year's dropdown, so cars saved with them still show a name
const LEGACY_COLORS = [
  { label: 'Light Orange', value: '#FFCC99' },
  { label: 'Dark Orange', value: '#993300' },
  { label: 'Tan', value: '#E6D4B8' },
  { label: 'Gold', value: '#FFD700' },
  { label: 'Dark Yellow', value: '#B8860B' },
  { label: 'Light Green', value: '#99FF99' },
  { label: 'Green', value: '#00FF00' },
  { label: 'Light Blue', value: '#99DDFF' },
  { label: 'Dark Blue', value: '#003399' },
  { label: 'Purple', value: '#9900FF' },
  { label: 'Dark Purple', value: '#4B0082' },
  { label: 'Light Pink', value: '#FFB3E6' },
  { label: 'Pink', value: '#FF00AA' },
  { label: 'Dark Pink', value: '#990066' },
  { label: 'White', value: '#EEEEEE' },
]

export const CAR_COLORS = [...COLOR_FAMILIES.flatMap((f) => f.shades), ...LEGACY_COLORS]

function findColor(color) {
  if (!color || typeof color !== 'string') return null
  const normalized = color.trim().toLowerCase()
  return CAR_COLORS.find((c) => c.label.toLowerCase() === normalized || c.value.toLowerCase() === normalized) || null
}

export function colorLabel(color) {
  return findColor(color)?.label || null
}

export function isDarkColor(color) {
  if (!color || typeof color !== 'string') {
    return false
  }

  const hex = (findColor(color)?.value || color).replace('#', '')

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return false
  }

  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const luminance = (0.299 * r) + (0.587 * g) + (0.114 * b)

  return luminance < 128
}
// Cars can hold a palette label ('Black') or a hex; always hand CSS a hex.
export function resolveColor(color) {
  if (!color || typeof color !== 'string') return null
  return findColor(color)?.value || color
}
