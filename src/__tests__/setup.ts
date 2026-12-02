import '@testing-library/jest-dom'
import { expect, afterEach, afterAll, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { server } from './mocks/server'
import * as matchers from '@testing-library/jest-dom/matchers'

// Extend Vitest matchers with jest-dom matchers
expect.extend(matchers)

// Setup MSW server.
// Start intercepting now, while the setup file loads and before any test module
// is imported: supabase-js captures the global fetch when the client is created
// at import time (src/services/supabase.ts), so starting MSW later (for example
// in beforeAll) lets its requests bypass the mocks and reach the real network.
// Unhandled requests fail the request loudly instead of passing through to
// whatever happens to listen on the test Supabase URL (e.g. a local
// `supabase start`).
server.listen({ onUnhandledRequest: 'error' })
afterEach(() => {
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())

// Mock IntersectionObserver (not implemented by jsdom)
class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null
  readonly rootMargin = ''
  readonly thresholds: ReadonlyArray<number> = []
  observe = vi.fn()
  disconnect = vi.fn()
  unobserve = vi.fn()
  takeRecords = vi.fn((): IntersectionObserverEntry[] => [])
}
globalThis.IntersectionObserver = MockIntersectionObserver

// Mock ResizeObserver (not implemented by jsdom)
class MockResizeObserver implements ResizeObserver {
  observe = vi.fn()
  disconnect = vi.fn()
  unobserve = vi.fn()
}
globalThis.ResizeObserver = MockResizeObserver

// Radix UI primitives (Select, DropdownMenu, Dialog) call pointer-capture and
// scrolling APIs that jsdom does not implement. Provide inert versions so the
// real components can be opened and driven with user-event.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = (_pointerId: number) => false
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = (_pointerId: number) => {}
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = (_pointerId: number) => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// Mock matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock scrollTo
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  value: vi.fn(),
})

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
})

// Mock crypto for ID generation
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: vi.fn(() => 'mocked-uuid'),
  },
})