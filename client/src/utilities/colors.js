export const CAR_COLORS = [
  { label: 'Light Red', value: '#FFCCCC' },
  { label: 'Red', value: '#FF0000' },
  { label: 'Dark Red', value: '#660000' },
  { label: 'Light Orange', value: '#FFCC99' },
  { label: 'Orange', value: '#FF6600' },
  { label: 'Dark Orange', value: '#993300' },
  { label: 'Tan', value: '#E6D4B8' },
  { label: 'Gold', value: '#FFD700' },
  { label: 'Dark Yellow', value: '#B8860B' },
  { label: 'Light Green', value: '#99FF99' },
  { label: 'Green', value: '#00FF00' },
  { label: 'Dark Green', value: '#004400' },
  { label: 'Light Blue', value: '#99DDFF' },
  { label: 'Blue', value: '#0080FF' },
  { label: 'Dark Blue', value: '#003399' },
  { label: 'Light Purple', value: '#E6CCFF' },
  { label: 'Purple', value: '#9900FF' },
  { label: 'Dark Purple', value: '#4B0082' },
  { label: 'Light Pink', value: '#FFB3E6' },
  { label: 'Pink', value: '#FF00AA' },
  { label: 'Dark Pink', value: '#990066' },
  { label: 'Black', value: '#000000' },
  { label: 'White', value: '#EEEEEE' },
]

export const colorClassByHex = {
  '#ffcccc': 'heat-car-number-color-ffcccc',
  '#ff0000': 'heat-car-number-color-ff0000',
  '#660000': 'heat-car-number-color-660000',
  '#ffcc99': 'heat-car-number-color-ffcc99',
  '#ff6600': 'heat-car-number-color-ff6600',
  '#993300': 'heat-car-number-color-993300',
  '#e6d4b8': 'heat-car-number-color-e6d4b8',
  '#ffd700': 'heat-car-number-color-ffd700',
  '#b8860b': 'heat-car-number-color-b8860b',
  '#99ff99': 'heat-car-number-color-99ff99',
  '#00ff00': 'heat-car-number-color-00ff00',
  '#004400': 'heat-car-number-color-004400',
  '#99ddff': 'heat-car-number-color-99ddff',
  '#0080ff': 'heat-car-number-color-0080ff',
  '#003399': 'heat-car-number-color-003399',
  '#e6ccff': 'heat-car-number-color-e6ccff',
  '#9900ff': 'heat-car-number-color-9900ff',
  '#4b0082': 'heat-car-number-color-4b0082',
  '#ffb3e6': 'heat-car-number-color-ffb3e6',
  '#ff00aa': 'heat-car-number-color-ff00aa',
  '#990066': 'heat-car-number-color-990066',
  '#000000': 'heat-car-number-color-000000',
  '#eeeeee': 'heat-car-number-color-eeeeee',
  black: 'heat-car-number-color-000000'
}

export const getColor = (string) => {
  const check = CAR_COLORS.find((color) => color.label.toLowerCase() === string.toLowerCase())
  return check || '#FFF'
}

export function isDarkColor(color) {
  if (!color || typeof color !== 'string') {
    return false
  }

  const normalized = color.trim().toLowerCase()
  const matched = CAR_COLORS.find(
    (carColor) => carColor.label.toLowerCase() === normalized || carColor.value.toLowerCase() === normalized,
  )

  const hex = (matched?.value || color).replace('#', '')

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    return false
  }

  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const luminance = (0.299 * r) + (0.587 * g) + (0.114 * b)

  return luminance < 128
}