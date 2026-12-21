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
// Cars can hold a palette label ('Black') or a hex; always hand CSS a hex.
export function resolveColor(color) {
  if (!color || typeof color !== 'string') return null
  const normalized = color.trim().toLowerCase()
  const matched = CAR_COLORS.find((c) => c.label.toLowerCase() === normalized || c.value.toLowerCase() === normalized)
  return matched?.value || color
}
