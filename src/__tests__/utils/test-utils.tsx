import type { ReactElement, ReactNode } from 'react'
import { render, type RenderOptions } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'
import type { User as SupabaseUser } from '@supabase/supabase-js'
import type { Group } from '@/types'
import type { useAuth } from '@/hooks/use-auth'

/*
 * Shared mock objects for component tests.
 *
 * This module deliberately does NOT call vi.mock(). vi.mock() is only hoisted
 * within the file that contains it, so a call made here would register after
 * the component under test (usually imported first) had already loaded the
 * real module, and would silently override the test file's own mocks when this
 * module happens to be imported first. Instead, wire the objects below up from
 * the test file with a hoisted vi.mock() and an async factory, for example:
 *
 *   vi.mock('@/hooks/use-auth', async () => {
 *     const { mockAuthContext } = await import('@/__tests__/utils/test-utils')
 *     return { useAuth: () => mockAuthContext }
 *   })
 *
 * The factory runs when the component first imports the module, and returns the
 * same object instances the test file gets from its own import of this module.
 */

// Mock toast functions (toastSuccess / toastError from '@/hooks')
export const mockToastSuccess = vi.fn()
export const mockToastError = vi.fn()

// Signed-in Supabase Auth user
export const mockSupabaseUser: SupabaseUser = {
  id: 'user-123',
  email: 'test@example.com',
  aud: 'authenticated',
  role: 'authenticated',
  app_metadata: { provider: 'email' },
  user_metadata: { full_name: 'Test User' },
  created_at: '2023-01-01T00:00:00Z',
}

type AuthContextValue = ReturnType<typeof useAuth>

// Return value of the current useAuth() hook (src/hooks/use-auth.ts, Supabase Auth)
export const mockAuthContext: AuthContextValue = {
  user: mockSupabaseUser,
  isLoading: false,
  isAuthenticated: true,
  isSignedIn: true,
  // Components under test never touch the client directly; service modules are mocked instead
  supabaseClient: {} as AuthContextValue['supabaseClient'],
  signIn: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  email: 'test@example.com',
  fullName: 'Test User',
}

// Mock groups for GroupSelector
export const mockGroups: Group[] = [
  {
    id: 'group-1',
    name: 'Family Group',
    description: 'Family subscriptions',
    created_by: 'user-123',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
  },
  {
    id: 'group-2',
    name: 'Work Group',
    description: 'Work-related subscriptions',
    created_by: 'user-123',
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z',
  },
]

// Mock return value of useCreateSubscription() (src/hooks/useSubscriptions.ts)
export const mockCreateSubscription = {
  mutateAsync: vi.fn(),
  isPending: false,
  isSuccess: false,
  isError: false,
  error: null as Error | null,
  reset: vi.fn(),
}

export const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  /** Query client to provide; pass one in to inspect or seed the cache from the test. */
  queryClient?: QueryClient
}

/**
 * Renders `ui` inside the providers the app's components expect
 * (currently a React Query client with retries disabled).
 */
const customRender = (
  ui: ReactElement,
  { queryClient = createTestQueryClient(), ...options }: CustomRenderOptions = {}
) => {
  const AllTheProviders = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  return render(ui, { wrapper: AllTheProviders, ...options })
}

export * from '@testing-library/react'
export { customRender as render }

// Helper functions for testing
export const waitForApiCall = (mock: any, timeout = 1000) => {
  return new Promise<void>((resolve, reject) => {
    const startTime = Date.now()
    const checkMock = () => {
      if (mock.calls?.length > 0) {
        resolve()
      } else if (Date.now() - startTime > timeout) {
        reject(new Error('API call timeout'))
      } else {
        setTimeout(checkMock, 10)
      }
    }
    checkMock()
  })
}

export const fillFormField = async (
  input: HTMLElement,
  value: string | number,
  userEvent: any
) => {
  await userEvent.clear(input)
  await userEvent.type(input, value.toString())
}

export const selectOption = async (
  select: HTMLElement,
  optionText: string,
  userEvent: any,
  screen: any
) => {
  await userEvent.click(select)
  const option = await screen.findByText(optionText)
  await userEvent.click(option)
}

// Mock timers utility
export const mockTimers = () => {
  vi.useFakeTimers()
  return {
    advanceTime: (ms: number) => vi.advanceTimersByTime(ms),
    runAllTimers: () => vi.runAllTimers(),
    restore: () => vi.useRealTimers(),
  }
}

/**
 * Resets every shared mock to its initial state, including mutable flags such
 * as `mockCreateSubscription.isPending`, so state set by one test cannot leak
 * into the next. mockReset() also drops queued mock*Once() values.
 */
export const resetAllMocks = () => {
  vi.clearAllMocks()
  mockToastSuccess.mockReset()
  mockToastError.mockReset()
  mockCreateSubscription.mutateAsync.mockReset()
  mockCreateSubscription.reset.mockReset()
  mockCreateSubscription.isPending = false
  mockCreateSubscription.isSuccess = false
  mockCreateSubscription.isError = false
  mockCreateSubscription.error = null
}
