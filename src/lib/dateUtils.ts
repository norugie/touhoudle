export function getTodayUTCDate(date = new Date()): string {
  const year = date.getUTCFullYear()
  const month = `${date.getUTCMonth() + 1}`.padStart(2, '0')
  const day = `${date.getUTCDate()}`.padStart(2, '0')

  return `${year}-${month}-${day}`
}

export function getDateHint(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}
