import dayjs from 'dayjs'

// Event dates are calendar days in local time, stored as 'YYYY-MM-DD'.
export const DATE_FORMAT = 'YYYY-MM-DD'

export function todayIso() {
  return dayjs().format(DATE_FORMAT)
}

export function formatEventDate(iso) {
  return iso ? dayjs(iso, DATE_FORMAT).format('MMM D, YYYY') : ''
}
