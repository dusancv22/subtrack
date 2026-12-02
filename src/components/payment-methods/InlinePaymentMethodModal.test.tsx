import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { InlinePaymentMethodModal } from './InlinePaymentMethodModal'
import { render } from '@/__tests__/utils/test-utils'
import { PaymentType, CardType } from '@/types/payment-method'
import type { PaymentMethod } from '@/types/payment-method'

// Mocks shared with the hoisted vi.mock factories below
const { mockMutate, mockToast } = vi.hoisted(() => ({
  mockMutate: vi.fn(),
  mockToast: vi.fn(),
}))

// The modal creates payment methods through the React Query mutation hook,
// calling mutate(data, { onSuccess, onError })
vi.mock('@/hooks/usePaymentMethods', () => ({
  useCreatePaymentMethod: () => ({ mutate: mockMutate, isPending: false }),
}))

// ...and reports results through useToast() from the hooks barrel
vi.mock('@/hooks', () => ({
  useToast: () => ({ toast: mockToast }),
}))

type MutateOptions = {
  onSuccess: (paymentMethod: PaymentMethod | undefined) => void
  onError: (error: unknown) => void
}

const NEXT_YEAR = new Date().getFullYear() + 1

const createdPaymentMethod: PaymentMethod = {
  id: 'pm-123',
  user_id: 'user-123',
  type: PaymentType.CREDIT_CARD,
  name: 'Test Card',
  card_name: 'John Doe',
  card_type: CardType.VISA,
  last_four: '1234',
  expiration_month: 12,
  expiration_year: NEXT_YEAR,
  is_default: false,
  is_active: true,
  created_at: '2023-01-01T00:00:00Z',
  updated_at: '2023-01-01T00:00:00Z',
}

describe('InlinePaymentMethodModal', () => {
  let user: ReturnType<typeof userEvent.setup>
  let mockOnOpenChange: ReturnType<typeof vi.fn>
  let mockOnPaymentMethodCreated: ReturnType<typeof vi.fn>

  const renderModal = (props: Partial<Parameters<typeof InlinePaymentMethodModal>[0]> = {}) =>
    render(
      <InlinePaymentMethodModal
        open={true}
        onOpenChange={mockOnOpenChange}
        onPaymentMethodCreated={mockOnPaymentMethodCreated}
        {...props}
      />
    )

  const nameInput = () => screen.getByLabelText('Name *')
  const submitButton = () => screen.getByRole('button', { name: 'Add Payment Method' })

  /** Fills in every field of a valid credit card. */
  const fillValidCard = async () => {
    await user.type(nameInput(), 'Test Card')
    await user.type(screen.getByLabelText('Name on Card *'), 'John Doe')
    // The card type is a Radix Select (the only combobox in the modal)
    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('option', { name: 'Visa' }))
    await user.type(screen.getByLabelText('Last 4 Digits *'), '1234')
    await user.type(screen.getByLabelText('Expiry Month *'), '12')
    await user.type(screen.getByLabelText('Expiry Year *'), String(NEXT_YEAR))
  }

  beforeEach(() => {
    user = userEvent.setup()
    mockOnOpenChange = vi.fn()
    mockOnPaymentMethodCreated = vi.fn()
    mockMutate.mockReset()
    mockToast.mockReset()
  })

  describe('Modal Rendering', () => {
    it('should render modal when open is true', () => {
      renderModal()

      expect(screen.getByRole('dialog', { name: 'Add Payment Method' })).toBeInTheDocument()
      expect(nameInput()).toBeInTheDocument()
      expect(submitButton()).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    })

    it('should not render modal when open is false', () => {
      renderModal({ open: false })

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      expect(screen.queryByText('Add Payment Method')).not.toBeInTheDocument()
    })

    it('should offer every payment type, with credit card selected by default', () => {
      renderModal()

      for (const label of ['Credit Card', 'Debit Card', 'Bank Account', 'PayPal', 'Other']) {
        expect(screen.getByRole('button', { name: label })).toBeInTheDocument()
      }
      // Card fields are shown because the default type is a credit card
      expect(screen.getByLabelText('Name on Card *')).toBeInTheDocument()
      expect(screen.getByText('Card Type *')).toBeInTheDocument()
      expect(screen.getByLabelText('Last 4 Digits *')).toBeInTheDocument()
      expect(screen.getByLabelText('Expiry Month *')).toBeInTheDocument()
      expect(screen.getByLabelText('Expiry Year *')).toBeInTheDocument()
    })

    it('should hide card fields when a non-card payment type is selected', async () => {
      renderModal()

      await user.click(screen.getByRole('button', { name: 'PayPal' }))

      expect(screen.queryByLabelText('Name on Card *')).not.toBeInTheDocument()
      expect(screen.queryByText('Card Type *')).not.toBeInTheDocument()
      expect(screen.queryByLabelText('Last 4 Digits *')).not.toBeInTheDocument()
    })
  })

  describe('Validation', () => {
    it('should not create a payment method when required fields are empty', async () => {
      renderModal()

      await user.click(submitButton())

      expect(mockMutate).not.toHaveBeenCalled()
    })

    it('should require a name', () => {
      renderModal()

      // Submit the form directly to exercise the component's own check
      // (the browser's `required` validation would otherwise block it first)
      fireEvent.submit(nameInput().closest('form')!)

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Error',
        description: 'Please enter a name for this payment method',
        variant: 'destructive',
      })
      expect(mockMutate).not.toHaveBeenCalled()
    })

    it('should require the name on card for card payments', async () => {
      renderModal()

      await user.type(nameInput(), 'Test Card')
      fireEvent.submit(nameInput().closest('form')!)

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Error',
        description: 'Name on card is required for card payments',
        variant: 'destructive',
      })
      expect(mockMutate).not.toHaveBeenCalled()
    })

    it('should require the card type for card payments', async () => {
      renderModal()

      await user.type(nameInput(), 'Test Card')
      await user.type(screen.getByLabelText('Name on Card *'), 'John Doe')
      await user.click(submitButton())

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Error',
        description: 'Card type is required for card payments',
        variant: 'destructive',
      })
      expect(mockMutate).not.toHaveBeenCalled()
    })

    it('should keep only digits in the last 4 digits field', async () => {
      renderModal()

      const lastFour = screen.getByLabelText('Last 4 Digits *')
      await user.type(lastFour, 'ab12cd34ef')

      expect(lastFour).toHaveValue('1234')
    })

    it('should reject expiry months outside 1-12', async () => {
      renderModal()

      const month = screen.getByLabelText('Expiry Month *')
      await user.type(month, '13')

      // "1" is accepted, the "3" that would make it 13 is rejected
      expect(month).toHaveValue('1')
    })
  })

  describe('Payment Method Creation', () => {
    it('should create payment method when form is submitted', async () => {
      mockMutate.mockImplementation((_data, options: MutateOptions) => {
        options.onSuccess(createdPaymentMethod)
      })

      renderModal()
      await fillValidCard()
      await user.click(submitButton())

      expect(mockMutate).toHaveBeenCalledTimes(1)
      expect(mockMutate).toHaveBeenCalledWith(
        {
          name: 'Test Card',
          type: PaymentType.CREDIT_CARD,
          card_name: 'John Doe',
          card_type: CardType.VISA,
          last_four: '1234',
          expiration_month: 12,
          expiration_year: NEXT_YEAR,
        },
        expect.objectContaining({
          onSuccess: expect.any(Function),
          onError: expect.any(Function),
        })
      )

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Success',
        description: 'Payment method added successfully',
      })
      expect(mockOnPaymentMethodCreated).toHaveBeenCalledWith('pm-123')
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })

    it('should not send card details for non-card payment types', async () => {
      renderModal()

      await user.click(screen.getByRole('button', { name: 'PayPal' }))
      await user.type(nameInput(), 'Work PayPal')
      await user.click(submitButton())

      expect(mockMutate).toHaveBeenCalledWith(
        {
          name: 'Work PayPal',
          type: PaymentType.PAYPAL,
          card_name: undefined,
          card_type: undefined,
          last_four: undefined,
          expiration_month: undefined,
          expiration_year: undefined,
        },
        expect.any(Object)
      )
    })

    it('should reset the form after a successful creation', async () => {
      mockMutate.mockImplementation((_data, options: MutateOptions) => {
        options.onSuccess(createdPaymentMethod)
      })

      renderModal()
      await fillValidCard()
      await user.click(submitButton())

      expect(nameInput()).toHaveValue('')
      expect(screen.getByLabelText('Name on Card *')).toHaveValue('')
      expect(screen.getByLabelText('Last 4 Digits *')).toHaveValue('')
    })

    it('should handle creation errors gracefully', async () => {
      mockMutate.mockImplementation((_data, options: MutateOptions) => {
        options.onError(new Error('Failed to create payment method'))
      })

      renderModal()
      await fillValidCard()
      await user.click(submitButton())

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Error',
        description: 'Failed to add payment method. Please try again.',
        variant: 'destructive',
      })

      // Should not report success or close on error, and the user can retry
      expect(mockOnPaymentMethodCreated).not.toHaveBeenCalled()
      expect(mockOnOpenChange).not.toHaveBeenCalled()
      expect(submitButton()).toBeEnabled()
      expect(nameInput()).toHaveValue('Test Card')
    })
  })

  describe('Loading States', () => {
    it('should show loading state and disable actions while creating', async () => {
      // Leave the mutation pending: neither callback is called
      mockMutate.mockImplementation(() => {})

      renderModal()
      await fillValidCard()
      await user.click(submitButton())

      const adding = screen.getByRole('button', { name: /adding/i })
      expect(adding).toBeDisabled()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    })
  })

  describe('Modal Close Behavior', () => {
    it('should close modal when cancel is clicked', async () => {
      renderModal()

      await user.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
      expect(mockMutate).not.toHaveBeenCalled()
    })

    it('should close modal when Escape is pressed', async () => {
      renderModal()

      await user.keyboard('{Escape}')

      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })

  describe('Integration with Parent Components', () => {
    it('should work without onPaymentMethodCreated callback', async () => {
      mockMutate.mockImplementation((_data, options: MutateOptions) => {
        options.onSuccess(createdPaymentMethod)
      })

      renderModal({ onPaymentMethodCreated: undefined })
      await fillValidCard()
      await user.click(submitButton())

      expect(mockToast).toHaveBeenCalledWith({
        title: 'Success',
        description: 'Payment method added successfully',
      })
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })

    it('should not report a created id when the mutation returns no payment method', async () => {
      mockMutate.mockImplementation((_data, options: MutateOptions) => {
        options.onSuccess(undefined)
      })

      renderModal()
      await fillValidCard()
      await user.click(submitButton())

      expect(mockOnPaymentMethodCreated).not.toHaveBeenCalled()
      expect(mockOnOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
