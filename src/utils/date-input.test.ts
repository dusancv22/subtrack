import { describe, it, expect } from 'vitest'
import { parseDateInput, toDateInputValue } from './date-input'

describe('parseDateInput', () => {
  it('reads YYYY-MM-DD as local midnight of that calendar day', () => {
    const date = parseDateInput('2026-12-04')
    expect([date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()]).toEqual([2026, 11, 4, 0])
  })

  it('returns an invalid date for malformed or impossible values', () => {
    expect(Number.isNaN(parseDateInput('').getTime())).toBe(true)
    expect(Number.isNaN(parseDateInput('12/04/2026').getTime())).toBe(true)
    expect(Number.isNaN(parseDateInput('2026-02-31').getTime())).toBe(true)
  })
})

describe('toDateInputValue', () => {
  it('formats the local calendar day with zero padding', () => {
    expect(toDateInputValue(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(toDateInputValue(new Date(2026, 11, 31, 0, 1))).toBe('2026-12-31')
  })

  it('round-trips with parseDateInput', () => {
    expect(toDateInputValue(parseDateInput('2027-03-09'))).toBe('2027-03-09')
  })
})
