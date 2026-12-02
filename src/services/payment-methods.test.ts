import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest'
import {
  getPaymentMethods,
  getPaymentMethodsWithUsage,
  getPaymentMethod,
  createPaymentMethod,
  updatePaymentMethod,
  deletePaymentMethod,
  setDefaultPaymentMethod,
  getExpiringPaymentMethods,
  getAffectedSubscriptions,
  getAvailablePaymentMethods,
  hasPaymentMethods,
  validatePaymentMethodData
} from './payment-methods'
import { supabase } from '@/lib/supabase'
import { PaymentType, CardType } from '@/types/payment-method'
import type {
  PaymentMethod,
  CreatePaymentMethodDto,
  UpdatePaymentMethodDto,
  ExpiringPaymentMethod
} from '@/types/payment-method'

// Mock Supabase client
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn()
  }
}))

// The module factory above replaces the client with bare vi.fn() mocks, so type
// it as such instead of as the real SupabaseClient.
const mockedSupabase = supabase as unknown as { from: Mock; rpc: Mock }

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

type QueryResult = { data?: unknown; error?: unknown; count?: number | null }

/**
 * Creates a stand-in for Supabase's PostgrestQueryBuilder.
 *
 * Like the real builder, every filter/modifier method returns the same builder,
 * and the builder is thenable: awaiting it at any point in the chain resolves to
 * `result`. This keeps the mock independent of how many `.eq()` / `.order()`
 * calls the service chains, while each method stays a spy for assertions.
 */
const createQueryBuilder = (result: QueryResult) => {
  const builder = {
    select: vi.fn(),
    eq: vi.fn(),
    or: vi.fn(),
    order: vi.fn(),
    single: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    then: (
      onFulfilled?: (value: QueryResult) => unknown,
      onRejected?: (reason: unknown) => unknown
    ) => Promise.resolve(result).then(onFulfilled, onRejected),
  }
  for (const method of [
    builder.select,
    builder.eq,
    builder.or,
    builder.order,
    builder.single,
    builder.insert,
    builder.update,
  ]) {
    method.mockReturnValue(builder)
  }
  return builder
}

describe('Payment Methods Service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // mockClear() keeps queued mockReturnValueOnce values, which would leak
    // between tests; reset the client mocks fully instead.
    mockedSupabase.from.mockReset()
    mockedSupabase.rpc.mockReset()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('getPaymentMethods', () => {
    it('should fetch payment methods successfully', async () => {
      const mockQueryBuilder = createQueryBuilder({ data: mockPaymentMethods, error: null })
      mockedSupabase.from.mockReturnValue(mockQueryBuilder)

      const result = await getPaymentMethods()

      expect(mockedSupabase.from).toHaveBeenCalledWith('payment_methods')
      expect(mockQueryBuilder.select).toHaveBeenCalledWith('*')
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(1, 'is_default', { ascending: false })
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(2, 'created_at', { ascending: false })
      expect(result).toEqual(mockPaymentMethods)
    })

    it('should handle fetch errors', async () => {
      const error = { message: 'Database error' }
      mockedSupabase.from.mockReturnValue(createQueryBuilder({ data: null, error }))

      await expect(getPaymentMethods()).rejects.toEqual(error)
    })

    it('should return empty array when no data', async () => {
      mockedSupabase.from.mockReturnValue(createQueryBuilder({ data: null, error: null }))

      const result = await getPaymentMethods()

      expect(result).toEqual([])
    })
  })

  describe('getPaymentMethodsWithUsage', () => {
    it('should fetch payment methods with usage statistics', async () => {
      const mockDataWithSubscriptions = [
        {
          ...mockPaymentMethods[0],
          subscriptions: [
            {
              id: 'sub-1',
              name: 'Netflix',
              cost: 15.99,
              currency: 'USD',
              billing_cycle: 'monthly',
              next_billing_date: '2024-02-01',
              is_active: true,
              group_id: null,
              groups: null
            }
          ]
        }
      ]

      const mockQueryBuilder = createQueryBuilder({ data: mockDataWithSubscriptions, error: null })
      mockedSupabase.from.mockReturnValue(mockQueryBuilder)

      const result = await getPaymentMethodsWithUsage()

      expect(mockedSupabase.from).toHaveBeenCalledWith('payment_methods')
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(1, 'is_default', { ascending: false })
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(2, 'created_at', { ascending: false })
      expect(result[0]).toMatchObject({
        ...mockPaymentMethods[0],
        linked_subscriptions: 1,
        total_monthly_cost: 15.99,
        affected_subscriptions: expect.any(Array)
      })
    })

    it('should calculate monthly costs for different billing cycles', async () => {
      const mockDataWithSubscriptions = [
        {
          ...mockPaymentMethods[0],
          subscriptions: [
            { cost: 120, billing_cycle: 'yearly', is_active: true },
            { cost: 5, billing_cycle: 'weekly', is_active: true },
            { cost: 1, billing_cycle: 'daily', is_active: true }
          ]
        }
      ]

      mockedSupabase.from.mockReturnValue(
        createQueryBuilder({ data: mockDataWithSubscriptions, error: null })
      )

      const result = await getPaymentMethodsWithUsage()

      // Yearly: 120/12 = 10, Weekly: 5*4.33 = 21.65, Daily: 1*30.44 = 30.44
      // Total: 10 + 21.65 + 30.44 = 62.09
      expect(result[0].total_monthly_cost).toBeCloseTo(62.09, 2)
    })

    it('should only include active subscriptions', async () => {
      const mockDataWithSubscriptions = [
        {
          ...mockPaymentMethods[0],
          subscriptions: [
            { cost: 15.99, billing_cycle: 'monthly', is_active: true },
            { cost: 9.99, billing_cycle: 'monthly', is_active: false }
          ]
        }
      ]

      mockedSupabase.from.mockReturnValue(
        createQueryBuilder({ data: mockDataWithSubscriptions, error: null })
      )

      const result = await getPaymentMethodsWithUsage()

      expect(result[0].linked_subscriptions).toBe(1)
      expect(result[0].total_monthly_cost).toBe(15.99)
    })
  })

  describe('getPaymentMethod', () => {
    it('should fetch single payment method by ID', async () => {
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: mockPaymentMethods[0], error: null })

      const result = await getPaymentMethod('pm-1')

      expect(mockedSupabase.from).toHaveBeenCalledWith('payment_methods')
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('id', 'pm-1')
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      expect(result).toEqual(mockPaymentMethods[0])
    })

    it('should return null when payment method not found', async () => {
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: null, error: { code: 'PGRST116' } })

      const result = await getPaymentMethod('nonexistent')

      expect(result).toBeNull()
    })

    it('should throw error for other database errors', async () => {
      const error = { message: 'Database connection error' }
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: null, error })

      await expect(getPaymentMethod('pm-1')).rejects.toEqual(error)
    })
  })

  describe('createPaymentMethod', () => {
    it('should create payment method successfully', async () => {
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

      const mockQueryBuilder = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: mockPaymentMethods[0], error: null })

      const result = await createPaymentMethod(createDto)

      expect(mockedSupabase.from).toHaveBeenCalledWith('payment_methods')
      expect(mockQueryBuilder.insert).toHaveBeenCalledWith([createDto])
      expect(result).toEqual(mockPaymentMethods[0])
    })

    it('should handle creation errors', async () => {
      const createDto: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Invalid Card',
        is_default: false
      }
      const error = { message: 'Validation failed' }

      const mockQueryBuilder = {
        insert: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: null, error })

      await expect(createPaymentMethod(createDto)).rejects.toEqual(error)
    })
  })

  describe('updatePaymentMethod', () => {
    it('should update payment method successfully', async () => {
      const updateDto: UpdatePaymentMethodDto = {
        name: 'Updated Personal Visa'
      }

      const updatedPaymentMethod = { ...mockPaymentMethods[0], name: 'Updated Personal Visa' }

      const mockQueryBuilder = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: updatedPaymentMethod, error: null })

      const result = await updatePaymentMethod('pm-1', updateDto)

      expect(mockQueryBuilder.update).toHaveBeenCalledWith({
        ...updateDto,
        updated_at: expect.any(String)
      })
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('id', 'pm-1')
      expect(result).toEqual(updatedPaymentMethod)
    })

    it('should handle update errors', async () => {
      const updateDto: UpdatePaymentMethodDto = {
        name: ''
      }
      const error = { message: 'Name cannot be empty' }

      const mockQueryBuilder = {
        update: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.single.mockResolvedValue({ data: null, error })

      await expect(updatePaymentMethod('pm-1', updateDto)).rejects.toEqual(error)
    })
  })

  describe('deletePaymentMethod', () => {
    it('should delete payment method successfully when no active subscriptions', async () => {
      // Mock subscriptions check - no active subscriptions
      const subscriptionsQueryBuilder = createQueryBuilder({ data: [], error: null })

      // Mock update (soft delete)
      const updateQueryBuilder = createQueryBuilder({ error: null })

      mockedSupabase.from
        .mockReturnValueOnce(subscriptionsQueryBuilder) // First call for subscriptions check
        .mockReturnValueOnce(updateQueryBuilder) // Second call for update

      await deletePaymentMethod('pm-1')

      expect(mockedSupabase.from).toHaveBeenNthCalledWith(1, 'subscriptions')
      expect(mockedSupabase.from).toHaveBeenNthCalledWith(2, 'payment_methods')
      expect(subscriptionsQueryBuilder.select).toHaveBeenCalledWith('id, name')
      expect(subscriptionsQueryBuilder.eq).toHaveBeenCalledWith('payment_method_id', 'pm-1')
      expect(subscriptionsQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      
      expect(updateQueryBuilder.update).toHaveBeenCalledWith({
        is_active: false,
        is_default: false,
        updated_at: expect.any(String)
      })
      expect(updateQueryBuilder.eq).toHaveBeenCalledWith('id', 'pm-1')
    })

    it('should throw error when payment method has active subscriptions', async () => {
      const activeSubscriptions = [
        { id: 'sub-1', name: 'Netflix' },
        { id: 'sub-2', name: 'Spotify' }
      ]

      mockedSupabase.from.mockReturnValue(
        createQueryBuilder({ data: activeSubscriptions, error: null })
      )

      await expect(deletePaymentMethod('pm-1')).rejects.toThrow(
        'Cannot delete payment method. It is currently being used by 2 active subscription(s): Netflix, Spotify'
      )
      // The soft delete must not run when the method is still in use
      expect(mockedSupabase.from).toHaveBeenCalledTimes(1)
    })

    it('should handle subscription check errors', async () => {
      const error = { message: 'Database error' }

      mockedSupabase.from.mockReturnValue(createQueryBuilder({ data: null, error }))

      await expect(deletePaymentMethod('pm-1')).rejects.toEqual(error)
    })

    it('should handle delete errors', async () => {
      // Mock subscriptions check - no active subscriptions
      const subscriptionsQueryBuilder = createQueryBuilder({ data: [], error: null })

      // Mock update error
      const updateError = { message: 'Update failed' }
      const updateQueryBuilder = createQueryBuilder({ error: updateError })

      mockedSupabase.from
        .mockReturnValueOnce(subscriptionsQueryBuilder)
        .mockReturnValueOnce(updateQueryBuilder)

      await expect(deletePaymentMethod('pm-1')).rejects.toEqual(updateError)
    })
  })

  describe('setDefaultPaymentMethod', () => {
    it('should set default payment method successfully', async () => {
      mockedSupabase.rpc.mockResolvedValue({ data: true, error: null })

      await setDefaultPaymentMethod('pm-1')

      expect(mockedSupabase.rpc).toHaveBeenCalledWith('set_default_payment_method', {
        payment_method_uuid: 'pm-1'
      })
    })

    it('should handle RPC errors', async () => {
      const error = { message: 'Payment method not found' }
      mockedSupabase.rpc.mockResolvedValue({ data: null, error })

      await expect(setDefaultPaymentMethod('pm-1')).rejects.toEqual(error)
    })

    it('should throw error when RPC returns false', async () => {
      mockedSupabase.rpc.mockResolvedValue({ data: false, error: null })

      await expect(setDefaultPaymentMethod('pm-1')).rejects.toThrow('Failed to set default payment method')
    })

    it('should throw error when RPC returns null', async () => {
      mockedSupabase.rpc.mockResolvedValue({ data: null, error: null })

      await expect(setDefaultPaymentMethod('pm-1')).rejects.toThrow('Failed to set default payment method')
    })
  })

  describe('getExpiringPaymentMethods', () => {
    it('should fetch expiring payment methods with default days ahead', async () => {
      const mockExpiringMethods: ExpiringPaymentMethod[] = [
        {
          ...mockPaymentMethods[0],
          days_until_expiration: 15,
          subscriptions_count: 2
        }
      ]

      mockedSupabase.rpc.mockResolvedValue({ data: mockExpiringMethods, error: null })

      const result = await getExpiringPaymentMethods()

      expect(mockedSupabase.rpc).toHaveBeenCalledWith('get_expiring_payment_methods', {
        days_ahead: 30
      })
      expect(result).toEqual(mockExpiringMethods)
    })

    it('should fetch expiring payment methods with custom days ahead', async () => {
      const mockExpiringMethods: ExpiringPaymentMethod[] = []

      mockedSupabase.rpc.mockResolvedValue({ data: mockExpiringMethods, error: null })

      const result = await getExpiringPaymentMethods(7)

      expect(mockedSupabase.rpc).toHaveBeenCalledWith('get_expiring_payment_methods', {
        days_ahead: 7
      })
      expect(result).toEqual(mockExpiringMethods)
    })

    it('should handle RPC errors', async () => {
      const error = { message: 'RPC error' }
      mockedSupabase.rpc.mockResolvedValue({ data: null, error })

      await expect(getExpiringPaymentMethods()).rejects.toEqual(error)
    })

    it('should return empty array when no data', async () => {
      mockedSupabase.rpc.mockResolvedValue({ data: null, error: null })

      const result = await getExpiringPaymentMethods()

      expect(result).toEqual([])
    })
  })

  describe('getAffectedSubscriptions', () => {
    it('should fetch affected subscriptions successfully', async () => {
      const mockSubscriptions = [
        {
          id: 'sub-1',
          name: 'Netflix',
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly'
        }
      ]

      mockedSupabase.rpc.mockResolvedValue({ data: mockSubscriptions, error: null })

      const result = await getAffectedSubscriptions('pm-1')

      expect(mockedSupabase.rpc).toHaveBeenCalledWith('get_affected_subscriptions', {
        payment_method_uuid: 'pm-1'
      })
      expect(result).toEqual(mockSubscriptions)
    })

    it('should handle RPC errors', async () => {
      const error = { message: 'Payment method not found' }
      mockedSupabase.rpc.mockResolvedValue({ data: null, error })

      await expect(getAffectedSubscriptions('pm-1')).rejects.toEqual(error)
    })
  })

  describe('getAvailablePaymentMethods', () => {
    it('should fetch available payment methods filtering by expiration', async () => {
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth() + 1

      const mockQueryBuilder = createQueryBuilder({ data: mockPaymentMethods, error: null })
      mockedSupabase.from.mockReturnValue(mockQueryBuilder)

      const result = await getAvailablePaymentMethods()

      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      expect(mockQueryBuilder.or).toHaveBeenCalledWith(
        `type.not.in.(credit_card,debit_card),and(expiration_year.gt.${currentYear}),and(expiration_year.eq.${currentYear},expiration_month.gte.${currentMonth})`
      )
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(1, 'is_default', { ascending: false })
      expect(mockQueryBuilder.order).toHaveBeenNthCalledWith(2, 'name', { ascending: true })
      expect(result).toEqual(mockPaymentMethods)
    })
  })

  describe('hasPaymentMethods', () => {
    it('should return true when user has payment methods', async () => {
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.eq.mockResolvedValue({ count: 2, error: null })

      const result = await hasPaymentMethods()

      expect(mockQueryBuilder.select).toHaveBeenCalledWith('id', { count: 'exact', head: true })
      expect(mockQueryBuilder.eq).toHaveBeenCalledWith('is_active', true)
      expect(result).toBe(true)
    })

    it('should return false when user has no payment methods', async () => {
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.eq.mockResolvedValue({ count: 0, error: null })

      const result = await hasPaymentMethods()

      expect(result).toBe(false)
    })

    it('should return false when count is null', async () => {
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.eq.mockResolvedValue({ count: null, error: null })

      const result = await hasPaymentMethods()

      expect(result).toBe(false)
    })

    it('should handle count errors', async () => {
      const error = { message: 'Database error' }
      const mockQueryBuilder = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis()
      }

      mockedSupabase.from.mockReturnValue(mockQueryBuilder as any)
      mockQueryBuilder.eq.mockResolvedValue({ count: null, error })

      await expect(hasPaymentMethods()).rejects.toEqual(error)
    })
  })

  describe('validatePaymentMethodData', () => {
    it('should return no errors for valid credit card data', () => {
      const validCardData: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: 'John Doe',
        last_four: '1234',
        card_type: CardType.VISA,
        expiration_month: 12,
        expiration_year: new Date().getFullYear() + 1,
        is_default: false
      }

      const errors = validatePaymentMethodData(validCardData)

      expect(errors).toEqual([])
    })

    it('should return no errors for valid PayPal data', () => {
      const validPayPalData: CreatePaymentMethodDto = {
        type: PaymentType.PAYPAL,
        name: 'Work PayPal',
        paypal_email: 'work@example.com',
        is_default: false
      }

      const errors = validatePaymentMethodData(validPayPalData)

      expect(errors).toEqual([])
    })

    it('should return no errors for valid bank account data', () => {
      const validBankData: CreatePaymentMethodDto = {
        type: PaymentType.BANK_ACCOUNT,
        name: 'Primary Checking',
        bank_name: 'Chase Bank',
        is_default: false
      }

      const errors = validatePaymentMethodData(validBankData)

      expect(errors).toEqual([])
    })

    it('should validate required name field', () => {
      const dataWithoutName: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: '',
        is_default: false
      }

      const errors = validatePaymentMethodData(dataWithoutName)

      expect(errors).toContain('Payment method name is required')
    })

    it('should validate credit card specific fields', () => {
      const invalidCardData: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: '',
        last_four: '123',
        card_type: '',
        expiration_month: 0,
        expiration_year: 2020,
        is_default: false
      }

      const errors = validatePaymentMethodData(invalidCardData)

      expect(errors).toContain('Name on card is required for card payments')
      expect(errors).toContain('Last 4 digits must be exactly 4 digits')
      expect(errors).toContain('Card type is required')
      expect(errors).toContain('Valid expiration month (1-12) is required')
      expect(errors).toContain('Valid expiration year is required')
    })

    it('should validate expired cards', () => {
      const expiredCardData: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Expired Card',
        card_name: 'John Doe',
        last_four: '1234',
        card_type: CardType.VISA,
        expiration_month: 1,
        expiration_year: 2023,
        is_default: false
      }

      const errors = validatePaymentMethodData(expiredCardData)

      expect(errors).toContain('Card has already expired')
    })

    it('should validate PayPal email', () => {
      const invalidPayPalData: CreatePaymentMethodDto = {
        type: PaymentType.PAYPAL,
        name: 'Work PayPal',
        paypal_email: 'invalid-email',
        is_default: false
      }

      const errors = validatePaymentMethodData(invalidPayPalData)

      expect(errors).toContain('Valid PayPal email address is required')
    })

    it('should validate bank account name', () => {
      const invalidBankData: CreatePaymentMethodDto = {
        type: PaymentType.BANK_ACCOUNT,
        name: 'Primary Checking',
        bank_name: '',
        is_default: false
      }

      const errors = validatePaymentMethodData(invalidBankData)

      expect(errors).toContain('Bank name is required for bank account payments')
    })

    it('should validate expiration month range', () => {
      const invalidCardData: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: 'John Doe',
        last_four: '1234',
        card_type: CardType.VISA,
        expiration_month: 13,
        expiration_year: new Date().getFullYear() + 1,
        is_default: false
      }

      const errors = validatePaymentMethodData(invalidCardData)

      expect(errors).toContain('Valid expiration month (1-12) is required')
    })

    it('should validate last four digits format', () => {
      const invalidCardData: CreatePaymentMethodDto = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: 'John Doe',
        last_four: 'abcd',
        card_type: CardType.VISA,
        expiration_month: 12,
        expiration_year: new Date().getFullYear() + 1,
        is_default: false
      }

      const errors = validatePaymentMethodData(invalidCardData)

      expect(errors).toContain('Last 4 digits must be exactly 4 digits')
    })

    it('should handle update data validation', () => {
      const updateData: UpdatePaymentMethodDto = {
        name: '',
        card_name: 'Updated Name'
      }

      const errors = validatePaymentMethodData(updateData)

      expect(errors).toContain('Payment method name is required')
    })

    it('should not validate type-specific fields when type is not provided in update', () => {
      const updateData: UpdatePaymentMethodDto = {
        name: 'Updated Name'
      }

      const errors = validatePaymentMethodData(updateData)

      expect(errors).toEqual([])
    })
  })
})