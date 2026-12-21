export function writeToLocalStorage(key, value) {
  localStorage[key] = JSON.stringify(value)
}

export function readFromLocalStorage(key) {
  const v = localStorage[key]
  if (!v) return null

  return JSON.parse(v)
}