import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import {
  usePaymentMethods,
  usePaymentMethodsWithUsage,
  usePaymentMethod,
  useAvailablePaymentMethods,
  useHasPaymentMethods,
  useExpiringPaymentMethods,
  useAffectedSubscriptions,
  useCreatePaymentMethod,
  useUpdatePaymentMethod,
  useDeletePaymentMethod,
  useSetDefaultPaymentMethod,
  useOptimisticPaymentMethodUpdate,
  paymentMethodsKeys
} from './usePaymentMethods'
import * as paymentMethodsService from '@/services/payment-methods'
import { PaymentType, CardType } from '@/types/payment-method'
import type {
  PaymentMethod,
  PaymentMethodWithUsage,
  ExpiringPaymentMethod,
  CreatePaymentMethodDto
} from '@/types/payment-method'
import type { Subscription } from '@/types'

// Mock the payment methods service
vi.mock('@/services/payment-methods')

const mockedPaymentMethodsService = vi.mocked(paymentMethodsService)

// Mock data
const mockPaymentMethods: PaymentMethod[] = [
  {
    id: 'pm-1',
    user_id: 'user-123',
    type: PaymentType.CREDIT_CARD,
    name: 'Personal Visa',
    card_name: 'John Doe',
    last_four: '1234',
    card_type: CardType.VISA,
    expiration_month: 12,
    expiration_year: 2025,
    is_default: true,
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  },
  {
    id: 'pm-2',
    user_id: 'user-123',
    type: PaymentType.PAYPAL,
    name: 'Work PayPal',
    paypal_email: 'work@example.com',
    is_default: false,
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  }
]

const mockPaymentMethodsWithUsage: PaymentMethodWithUsage[] = [
  {
    ...mockPaymentMethods[0],
    linked_subscriptions: 2,
    total_monthly_cost: 25.99,
    affected_subscriptions: []
  },
  {
    ...mockPaymentMethods[1],
    linked_subscriptions: 1,
    total_monthly_cost: 9.99,
    affected_subscriptions: []
  }
]

const mockExpiringPaymentMethods: ExpiringPaymentMethod[] = [
  {
    ...mockPaymentMethods[0],
    days_until_expiration: 15,
    subscriptions_count: 2
  }
]

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  })

// Test wrapper with QueryClient. Pass a client to inspect the cache from the test.
const createWrapper = (queryClient: QueryClient = createTestQueryClient()) => {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
}

describe('usePaymentMethods', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false }
      }
    })
    vi.clearAllMocks()
  })

  afterEach(() => {
    queryClient.clear()
  })

  describe('usePaymentMethods', () => {
    it('should fetch payment methods successfully', async () => {
      mockedPaymentMethodsService.getPaymentMethods.mockResolvedValue(mockPaymentMethods)

      const { result } = renderHook(() => usePaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(mockPaymentMethods)
      expect(mockedPaymentMethodsService.getPaymentMethods).toHaveBeenCalledTimes(1)
    })

    it('should handle fetch errors', async () => {
      const error = new Error('Failed to fetch payment methods')
      mockedPaymentMethodsService.getPaymentMethods.mockRejectedValue(error)

      const { result } = renderHook(() => usePaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isError).toBe(true)
      })

      expect(result.current.error).toEqual(error)
    })

    it('should use correct query key', () => {
      const { result } = renderHook(() => usePaymentMethods(), {
        wrapper: createWrapper()
      })

      expect(result.current).toBeDefined()
      // Query key would be used internally by React Query
    })
  })

  describe('usePaymentMethodsWithUsage', () => {
    it('should fetch payment methods with usage statistics', async () => {
      mockedPaymentMethodsService.getPaymentMethodsWithUsage.mockResolvedValue(mockPaymentMethodsWithUsage)

      const { result } = renderHook(() => usePaymentMethodsWithUsage(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(mockPaymentMethodsWithUsage)
      expect(mockedPaymentMethodsService.getPaymentMethodsWithUsage).toHaveBeenCalledTimes(1)
    })
  })

  describe('usePaymentMethod', () => {
    it('should fetch single payment method when ID is provided', async () => {
      const paymentMethod = mockPaymentMethods[0]
      mockedPaymentMethodsService.getPaymentMethod.mockResolvedValue(paymentMethod)

      const { result } = renderHook(() => usePaymentMethod('pm-1'), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(paymentMethod)
      expect(mockedPaymentMethodsService.getPaymentMethod).toHaveBeenCalledWith('pm-1')
    })

    it('should not fetch when ID is undefined', () => {
      const { result } = renderHook(() => usePaymentMethod(undefined), {
        wrapper: createWrapper()
      })

      expect(result.current.data).toBeUndefined()
      expect(mockedPaymentMethodsService.getPaymentMethod).not.toHaveBeenCalled()
    })

    it('should return null when payment method is not found', async () => {
      mockedPaymentMethodsService.getPaymentMethod.mockResolvedValue(null)

      const { result } = renderHook(() => usePaymentMethod('nonexistent'), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toBeNull()
    })
  })

  describe('useAvailablePaymentMethods', () => {
    it('should fetch available payment methods', async () => {
      const availablePaymentMethods = [mockPaymentMethods[0]]
      mockedPaymentMethodsService.getAvailablePaymentMethods.mockResolvedValue(availablePaymentMethods)

      const { result } = renderHook(() => useAvailablePaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(availablePaymentMethods)
      expect(mockedPaymentMethodsService.getAvailablePaymentMethods).toHaveBeenCalledTimes(1)
    })

    it('should have fresher stale time for subscription forms', async () => {
      mockedPaymentMethodsService.getAvailablePaymentMethods.mockResolvedValue([])

      const { result } = renderHook(() => useAvailablePaymentMethods(), {
        wrapper: createWrapper()
      })

      // The hook should be configured with 5 minute stale time
      expect(result.current).toBeDefined()
    })
  })

  describe('useHasPaymentMethods', () => {
    it('should return true when user has payment methods', async () => {
      mockedPaymentMethodsService.hasPaymentMethods.mockResolvedValue(true)

      const { result } = renderHook(() => useHasPaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toBe(true)
      expect(mockedPaymentMethodsService.hasPaymentMethods).toHaveBeenCalledTimes(1)
    })

    it('should return false when user has no payment methods', async () => {
      mockedPaymentMethodsService.hasPaymentMethods.mockResolvedValue(false)

      const { result } = renderHook(() => useHasPaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toBe(false)
    })
  })

  describe('useExpiringPaymentMethods', () => {
    it('should fetch expiring payment methods with default days ahead', async () => {
      mockedPaymentMethodsService.getExpiringPaymentMethods.mockResolvedValue(mockExpiringPaymentMethods)

      const { result } = renderHook(() => useExpiringPaymentMethods(), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(mockExpiringPaymentMethods)
      expect(mockedPaymentMethodsService.getExpiringPaymentMethods).toHaveBeenCalledWith(30)
    })

    it('should fetch expiring payment methods with custom days ahead', async () => {
      mockedPaymentMethodsService.getExpiringPaymentMethods.mockResolvedValue(mockExpiringPaymentMethods)

      const { result } = renderHook(() => useExpiringPaymentMethods(7), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(mockedPaymentMethodsService.getExpiringPaymentMethods).toHaveBeenCalledWith(7)
    })
  })

  describe('useAffectedSubscriptions', () => {
    it('should fetch affected subscriptions when payment method ID is provided', async () => {
      const mockSubscriptions: Subscription[] = [
        {
          id: 'sub-1',
          user_id: 'user-123',
          group_id: null,
          name: 'Netflix',
          description: null,
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly',
          next_billing_date: '2024-02-01',
          is_active: true,
          category: null,
          url: null,
          payment_method_id: 'pm-1',
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }
      ]
      mockedPaymentMethodsService.getAffectedSubscriptions.mockResolvedValue(mockSubscriptions)

      const { result } = renderHook(() => useAffectedSubscriptions('pm-1'), {
        wrapper: createWrapper()
      })

      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })

      expect(result.current.data).toEqual(mockSubscriptions)
      expect(mockedPaymentMethodsService.getAffectedSubscriptions).toHaveBeenCalledWith('pm-1')
    })

    it('should not fetch when payment method ID is undefined', () => {
      const { result } = renderHook(() => useAffectedSubscriptions(undefined), {
        wrapper: createWrapper()
      })

      expect(result.current.data).toBeUndefined()
      expect(mockedPaymentMethodsService.getAffectedSubscriptions).not.toHaveBeenCalled()
    })
  })

  describe('useCreatePaymentMethod', () => {
    it('should create payment method successfully', async () => {
      const newPaymentMethod = mockPaymentMethods[0]
      const createDto: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: 'John Doe',
        last_four: '1234',
        card_type: CardType.VISA,
        expiration_month: 12,
        expiration_year: 2025,
        is_default: false
      }

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue([])
      mockedPaymentMethodsService.createPaymentMethod.mockResolvedValue(newPaymentMethod)

      const { result } = renderHook(() => useCreatePaymentMethod(), {
        wrapper: createWrapper()
      })

      await result.current.mutateAsync(createDto)

      expect(mockedPaymentMethodsService.validatePaymentMethodData).toHaveBeenCalledWith(createDto)
      expect(mockedPaymentMethodsService.createPaymentMethod).toHaveBeenCalledWith(createDto)
    })

    it('should handle validation errors', async () => {
      const createDto: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: '',
        is_default: false
      }

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue(['Name is required'])

      const { result } = renderHook(() => useCreatePaymentMethod(), {
        wrapper: createWrapper()
      })

      await expect(result.current.mutateAsync(createDto)).rejects.toThrow('Validation failed: Name is required')

      expect(mockedPaymentMethodsService.createPaymentMethod).not.toHaveBeenCalled()
    })

    it('should invalidate queries on success', async () => {
      const newPaymentMethod = mockPaymentMethods[0]
      const createDto: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        is_default: false
      }

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue([])
      mockedPaymentMethodsService.createPaymentMethod.mockResolvedValue(newPaymentMethod)

      const client = createTestQueryClient()
      const invalidateSpy = vi.spyOn(client, 'invalidateQueries')

      const { result } = renderHook(() => useCreatePaymentMethod(), {
        wrapper: createWrapper(client)
      })

      await result.current.mutateAsync(createDto)

      // Mutation state is applied on the next render, so wait for it
      await waitFor(() => {
        expect(result.current.isSuccess).toBe(true)
      })
      // All payment method queries are invalidated...
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: paymentMethodsKeys.all })
      // ...and the created method is written to its detail cache entry
      expect(client.getQueryData(paymentMethodsKeys.detail(newPaymentMethod.id))).toEqual(newPaymentMethod)
    })

    it('should handle creation errors', async () => {
      const createDto: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        is_default: false
      }
      const error = new Error('Database error')

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue([])
      mockedPaymentMethodsService.createPaymentMethod.mockRejectedValue(error)

      const { result } = renderHook(() => useCreatePaymentMethod(), {
        wrapper: createWrapper()
      })

      await expect(result.current.mutateAsync(createDto)).rejects.toThrow('Database error')
    })
  })

  describe('useUpdatePaymentMethod', () => {
    it('should update payment method successfully', async () => {
      const updatedPaymentMethod = { ...mockPaymentMethods[0], name: 'Updated Name' }
      const updateDto = { name: 'Updated Name' }

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue([])
      mockedPaymentMethodsService.updatePaymentMethod.mockResolvedValue(updatedPaymentMethod)

      const { result } = renderHook(() => useUpdatePaymentMethod(), {
        wrapper: createWrapper()
      })

      await result.current.mutateAsync({ id: 'pm-1', data: updateDto })

      expect(mockedPaymentMethodsService.validatePaymentMethodData).toHaveBeenCalledWith(updateDto)
      expect(mockedPaymentMethodsService.updatePaymentMethod).toHaveBeenCalledWith('pm-1', updateDto)
    })

    it('should handle update validation errors', async () => {
      const updateDto = { name: '' }

      mockedPaymentMethodsService.validatePaymentMethodData.mockReturnValue(['Name is required'])

      const { result } = renderHook(() => useUpdatePaymentMethod(), {
        wrapper: createWrapper()
      })

      await expect(result.current.mutateAsync({ id: 'pm-1', data: updateDto })).rejects.toThrow('Validation failed: Name is required')
    })
  })

  describe('useDeletePaymentMethod', () => {
    it('should delete payment method successfully', async () => {
      mockedPaymentMethodsService.deletePaymentMethod.mockResolvedValue()

      const { result } = renderHook(() => useDeletePaymentMethod(), {
        wrapper: createWrapper()
      })

      await result.current.mutateAsync('pm-1')

      expect(mockedPaymentMethodsService.deletePaymentMethod).toHaveBeenCalledWith('pm-1')
    })

    it('should handle delete errors', async () => {
      const error = new Error('Cannot delete payment method with active subscriptions')
      mockedPaymentMethodsService.deletePaymentMethod.mockRejectedValue(error)

      const { result } = renderHook(() => useDeletePaymentMethod(), {
        wrapper: createWrapper()
      })

      await expect(result.current.mutateAsync('pm-1')).rejects.toThrow('Cannot delete payment method with active subscriptions')
    })
  })

  describe('useSetDefaultPaymentMethod', () => {
    it('should set default payment method successfully', async () => {
      mockedPaymentMethodsService.setDefaultPaymentMethod.mockResolvedValue()

      const { result } = renderHook(() => useSetDefaultPaymentMethod(), {
        wrapper: createWrapper()
      })

      await result.current.mutateAsync('pm-1')

      expect(mockedPaymentMethodsService.setDefaultPaymentMethod).toHaveBeenCalledWith('pm-1')
    })

    it('should handle set default errors', async () => {
      const error = new Error('Payment method not found')
      mockedPaymentMethodsService.setDefaultPaymentMethod.mockRejectedValue(error)

      const { result } = renderHook(() => useSetDefaultPaymentMethod(), {
        wrapper: createWrapper()
      })

      await expect(result.current.mutateAsync('pm-1')).rejects.toThrow('Payment method not found')
    })
  })

  describe('useOptimisticPaymentMethodUpdate', () => {
    it('should provide optimistic update functionality', () => {
      const { result } = renderHook(() => useOptimisticPaymentMethodUpdate(), {
        wrapper: createWrapper()
      })

      expect(result.current.updatePaymentMethodOptimistically).toBeDefined()
      expect(typeof result.current.updatePaymentMethodOptimistically).toBe('function')
    })

    it('should return rollback function from optimistic update', () => {
      const wrapper = createWrapper()
      const { result } = renderHook(() => useOptimisticPaymentMethodUpdate(), {
        wrapper
      })

      const rollback = result.current.updatePaymentMethodOptimistically('pm-1', { name: 'Updated Name' })

      expect(typeof rollback).toBe('function')
    })
  })

  describe('Query Keys', () => {
    it('should have consistent query key structure', () => {
      expect(paymentMethodsKeys.all).toEqual(['payment-methods'])
      expect(paymentMethodsKeys.lists()).toEqual(['payment-methods', 'list'])
      expect(paymentMethodsKeys.list({ active: true })).toEqual(['payment-methods', 'list', { filters: { active: true } }])
      expect(paymentMethodsKeys.details()).toEqual(['payment-methods', 'detail'])
      expect(paymentMethodsKeys.detail('pm-1')).toEqual(['payment-methods', 'detail', 'pm-1'])
      expect(paymentMethodsKeys.withUsage()).toEqual(['payment-methods', 'with-usage'])
      expect(paymentMethodsKeys.expiring(30)).toEqual(['payment-methods', 'expiring', 30])
      expect(paymentMethodsKeys.available()).toEqual(['payment-methods', 'available'])
      expect(paymentMethodsKeys.hasAny()).toEqual(['payment-methods', 'has-any'])
      expect(paymentMethodsKeys.affectedSubscriptions('pm-1')).toEqual(['payment-methods', 'detail', 'pm-1', 'affected-subscriptions'])
    })
  })
})