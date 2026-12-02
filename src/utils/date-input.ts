/**
 * Helpers for <input type="date"> values ("YYYY-MM-DD").
 *
 * `new Date("2026-12-04")` is midnight UTC, which is still 3 December in time
 * zones behind UTC, and `toISOString()` gives the UTC date, which can already be
 * tomorrow in time zones ahead of UTC. A billing date is a calendar day, so
 * these helpers always work in the user's local time.
 */

const DATE_INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Parse a date input value as a local calendar date (local midnight).
 * @param value - "YYYY-MM-DD"
 * @returns the local date, or an invalid Date if the value is not a real calendar day
 */
export function parseDateInput(value: string): Date {
  const match = DATE_INPUT_PATTERN.exec(value)
  if (!match) return new Date(NaN)
  const [, y, m, d] = match.map(Number)
  const date = new Date(y, m - 1, d)
  // Reject impossible days such as 2026-02-31, which Date would roll over
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) {
    return new Date(NaN)
  }
  return date
}

/**
 * Format a date as a date input value, using the local calendar day.
 * @param date - any Date
 * @returns "YYYY-MM-DD"
 */
export function toDateInputValue(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}
