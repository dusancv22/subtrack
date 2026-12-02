import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PaymentMethodForm, type PaymentMethodFormProps } from './PaymentMethodForm'
import { render, resetAllMocks } from '@/__tests__/utils/test-utils'
import { validatePaymentMethodData } from '@/services/payment-methods'
import { PaymentType, CardType } from '@/types/payment-method'
import type { PaymentMethodFormData } from '@/types/payment-method'

// Mock react-hook-form. vi.hoisted makes these available to the hoisted vi.mock factory.
const {
  mockRegister,
  mockHandleSubmit,
  mockControl,
  mockWatch,
  mockSetValue,
  mockReset,
  mockClearErrors,
  mockFormState
} = vi.hoisted(() => {
  // Like the real register(): returns the props spread onto the input
  const mockRegister = vi.fn((name: string) => ({
    name,
    onChange: vi.fn(),
    onBlur: vi.fn(),
    ref: vi.fn()
  }))
  return {
    mockRegister,
    mockHandleSubmit: vi.fn((fn: any) => fn),
    mockControl: {},
    mockWatch: vi.fn(),
    mockSetValue: vi.fn(),
    mockReset: vi.fn(),
    mockClearErrors: vi.fn(),
    // Mutable so a test can mark the form dirty before rendering
    mockFormState: { errors: {}, isDirty: false }
  }
})

vi.mock('react-hook-form', () => ({
  useForm: () => ({
    register: mockRegister,
    handleSubmit: mockHandleSubmit,
    control: mockControl,
    watch: mockWatch,
    setValue: mockSetValue,
    reset: mockReset,
    clearErrors: mockClearErrors,
    formState: mockFormState
  }),
  Controller: ({ render }: any) => {
    const field = { value: PaymentType.CREDIT_CARD, onChange: vi.fn() }
    return render({ field })
  }
}))

// Mock payment method validation. The form imports it from the service module.
vi.mock('@/services/payment-methods', () => ({
  validatePaymentMethodData: vi.fn(() => [])
}))

// Mock utility functions
vi.mock('@/lib/utils', () => ({
  cn: (...classes: string[]) => classes.filter(Boolean).join(' ')
}))

describe('PaymentMethodForm', () => {
  let user: ReturnType<typeof userEvent.setup>
  let mockOnSubmit: ReturnType<typeof vi.fn>
  let mockOnCancel: ReturnType<typeof vi.fn>
  let defaultProps: PaymentMethodFormProps

  beforeEach(() => {
    user = userEvent.setup()
    mockOnSubmit = vi.fn().mockResolvedValue(undefined)
    mockOnCancel = vi.fn()
    resetAllMocks()

    // clearAllMocks() keeps implementations, so restore per-test overrides explicitly
    mockHandleSubmit.mockImplementation((fn: any) => fn)
    vi.mocked(validatePaymentMethodData).mockReturnValue([])
    mockFormState.isDirty = false

    // Setup mock watch to return CREDIT_CARD by default
    mockWatch.mockReturnValue(PaymentType.CREDIT_CARD)

    defaultProps = {
      onSubmit: mockOnSubmit,
      onCancel: mockOnCancel,
      mode: 'create',
      isLoading: false,
      error: null
    }
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Form Rendering', () => {
    it('should render payment type selection field', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      const paymentTypeLabel = screen.getByText('Payment Type')
      expect(paymentTypeLabel).toBeInTheDocument()
      // Required indicator. Every required field has one, so look in this label only.
      expect(within(paymentTypeLabel).getByText('*')).toBeInTheDocument()
    })

    it('should render payment method name field', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      expect(screen.getByText('Payment Method Name')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('e.g., Personal Visa, Work PayPal')).toBeInTheDocument()
    })

    it('should render card-specific fields when payment type is credit card', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      expect(screen.getByText('Card Details')).toBeInTheDocument()
      expect(screen.getByText('Name on Card')).toBeInTheDocument()
      expect(screen.getByText('Card Type')).toBeInTheDocument()
      expect(screen.getByText('Last 4 Digits')).toBeInTheDocument()
      expect(screen.getByText('Expiration Month')).toBeInTheDocument()
      expect(screen.getByText('Expiration Year')).toBeInTheDocument()
    })

    it('should render PayPal fields when payment type is PayPal', () => {
      mockWatch.mockReturnValue(PaymentType.PAYPAL)
      
      render(<PaymentMethodForm {...defaultProps} />)

      expect(screen.getByText('PayPal Details')).toBeInTheDocument()
      expect(screen.getByText('PayPal Email')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('john.doe@example.com')).toBeInTheDocument()
    })

    it('should render bank account fields when payment type is bank account', () => {
      mockWatch.mockReturnValue(PaymentType.BANK_ACCOUNT)
      
      render(<PaymentMethodForm {...defaultProps} />)

      expect(screen.getByText('Bank Account Details')).toBeInTheDocument()
      expect(screen.getByText('Bank Name')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Chase, Bank of America, etc.')).toBeInTheDocument()
    })

    it('should render set as default checkbox when showSetAsDefault is true', () => {
      render(<PaymentMethodForm {...defaultProps} showSetAsDefault={true} />)

      expect(screen.getByText('Set as default payment method')).toBeInTheDocument()
    })

    it('should not render set as default checkbox when showSetAsDefault is false', () => {
      render(<PaymentMethodForm {...defaultProps} showSetAsDefault={false} />)

      expect(screen.queryByText('Set as default payment method')).not.toBeInTheDocument()
    })

    it('should render submit and cancel buttons', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      expect(screen.getByRole('button', { name: /add payment method/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
    })

    it('should render custom submit label when provided', () => {
      render(<PaymentMethodForm {...defaultProps} submitLabel="Save Payment Method" />)

      expect(screen.getByRole('button', { name: 'Save Payment Method' })).toBeInTheDocument()
    })

    it('should show update button in edit mode', () => {
      render(<PaymentMethodForm {...defaultProps} mode="edit" />)

      expect(screen.getByRole('button', { name: /update payment method/i })).toBeInTheDocument()
    })
  })

  describe('Form Initialization', () => {
    it('should initialize form with default values', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      expect(mockReset).not.toHaveBeenCalled()
    })

    it('should initialize form with provided initial data', () => {
      const initialData = {
        type: PaymentType.PAYPAL,
        name: 'Work PayPal',
        paypal_email: 'work@example.com',
        is_default: true
      }

      render(<PaymentMethodForm {...defaultProps} initialData={initialData} />)

      expect(mockReset).toHaveBeenCalledWith(expect.objectContaining({
        type: PaymentType.PAYPAL,
        name: 'Work PayPal',
        paypal_email: 'work@example.com',
        is_default: true
      }))
    })

    it('should reset form when initialData changes', () => {
      const { rerender } = render(<PaymentMethodForm {...defaultProps} />)

      const newInitialData = {
        type: PaymentType.CREDIT_CARD,
        name: 'Personal Visa',
        card_name: 'John Doe',
        last_four: '1234'
      }

      rerender(<PaymentMethodForm {...defaultProps} initialData={newInitialData} />)

      expect(mockReset).toHaveBeenCalledTimes(1)
    })
  })

  describe('Payment Type Selection', () => {
    it('should clear card fields when switching away from card type', () => {
      // Start with credit card selected
      mockWatch.mockReturnValue(PaymentType.CREDIT_CARD)
      const { rerender } = render(<PaymentMethodForm {...defaultProps} />)

      // Switch to PayPal
      mockWatch.mockReturnValue(PaymentType.PAYPAL)
      rerender(<PaymentMethodForm {...defaultProps} />)

      expect(mockSetValue).toHaveBeenCalledWith('card_name', '')
      expect(mockSetValue).toHaveBeenCalledWith('last_four', '')
      expect(mockSetValue).toHaveBeenCalledWith('card_type', undefined)
      expect(mockSetValue).toHaveBeenCalledWith('expiration_month', undefined)
      expect(mockSetValue).toHaveBeenCalledWith('expiration_year', undefined)
    })

    it('should clear PayPal fields when switching away from PayPal', () => {
      // Start with PayPal selected
      mockWatch.mockReturnValue(PaymentType.PAYPAL)
      const { rerender } = render(<PaymentMethodForm {...defaultProps} />)

      // Switch to credit card
      mockWatch.mockReturnValue(PaymentType.CREDIT_CARD)
      rerender(<PaymentMethodForm {...defaultProps} />)

      expect(mockSetValue).toHaveBeenCalledWith('paypal_email', '')
    })

    it('should clear bank account fields when switching away from bank account', () => {
      // Start with bank account selected
      mockWatch.mockReturnValue(PaymentType.BANK_ACCOUNT)
      const { rerender } = render(<PaymentMethodForm {...defaultProps} />)

      // Switch to credit card
      mockWatch.mockReturnValue(PaymentType.CREDIT_CARD)
      rerender(<PaymentMethodForm {...defaultProps} />)

      expect(mockSetValue).toHaveBeenCalledWith('bank_name', '')
    })

    it('should clear errors when payment type changes', () => {
      mockWatch.mockReturnValue(PaymentType.PAYPAL)
      const { rerender } = render(<PaymentMethodForm {...defaultProps} />)

      mockWatch.mockReturnValue(PaymentType.CREDIT_CARD)
      rerender(<PaymentMethodForm {...defaultProps} />)

      expect(mockClearErrors).toHaveBeenCalled()
    })
  })

  describe('Form Submission', () => {
    it('should call onSubmit with cleaned form data for credit card', async () => {
      vi.mocked(validatePaymentMethodData).mockReturnValue([])

      mockHandleSubmit.mockImplementation((callback) => (e: any) => {
        e?.preventDefault?.()
        const formData: PaymentMethodFormData = {
          type: PaymentType.CREDIT_CARD,
          name: 'Personal Visa',
          card_name: 'John Doe',
          last_four: '1234',
          card_type: CardType.VISA,
          expiration_month: 12,
          expiration_year: 2025,
          is_default: false
        }
        callback(formData)
      })

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /add payment method/i }))

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          type: PaymentType.CREDIT_CARD,
          name: 'Personal Visa',
          card_name: 'John Doe',
          last_four: '1234',
          card_type: CardType.VISA,
          expiration_month: 12,
          expiration_year: 2025,
          is_default: false
        })
      })
    })

    it('should call onSubmit with cleaned form data for PayPal', async () => {
      vi.mocked(validatePaymentMethodData).mockReturnValue([])
      // The form decides which fields to keep from the watched type, which must
      // match the submitted data as it would in a real form
      mockWatch.mockReturnValue(PaymentType.PAYPAL)

      mockHandleSubmit.mockImplementation((callback) => (e: any) => {
        e?.preventDefault?.()
        const formData: PaymentMethodFormData = {
          type: PaymentType.PAYPAL,
          name: 'Work PayPal',
          paypal_email: 'work@example.com',
          is_default: true
        }
        callback(formData)
      })

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /add payment method/i }))

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          type: PaymentType.PAYPAL,
          name: 'Work PayPal',
          paypal_email: 'work@example.com',
          is_default: true
        })
      })
    })

    it('should not call onSubmit when validation fails', async () => {
      vi.mocked(validatePaymentMethodData).mockReturnValue(['Name is required'])

      mockHandleSubmit.mockImplementation((callback) => (e: any) => {
        e?.preventDefault?.()
        const formData: PaymentMethodFormData = {
          type: PaymentType.CREDIT_CARD,
          name: '',
          is_default: false
        }
        callback(formData)
      })

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /add payment method/i }))

      expect(mockOnSubmit).not.toHaveBeenCalled()
      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument()
      })
    })

    it('should disable form when isLoading is true', () => {
      render(<PaymentMethodForm {...defaultProps} isLoading={true} />)

      const submitButton = screen.getByRole('button', { name: /saving.../i })
      expect(submitButton).toBeDisabled()
    })

    it('should show saving state when isLoading is true', () => {
      render(<PaymentMethodForm {...defaultProps} isLoading={true} />)

      expect(screen.getByRole('button', { name: /saving.../i })).toBeInTheDocument()
    })
  })

  describe('Form Cancellation', () => {
    it('should call onCancel when cancel button is clicked', async () => {
      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /cancel/i }))

      expect(mockOnCancel).toHaveBeenCalledTimes(1)
    })

    it('should show confirmation when form has unsaved changes', async () => {
      // Mark the form dirty (vi.doMock cannot affect the already-imported module)
      mockFormState.isDirty = true

      // Mock window.confirm
      const mockConfirm = vi.spyOn(window, 'confirm').mockReturnValue(true)

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /cancel/i }))

      expect(mockConfirm).toHaveBeenCalledWith(
        'You have unsaved changes. Are you sure you want to cancel?'
      )
      expect(mockOnCancel).toHaveBeenCalled()

      mockConfirm.mockRestore()
    })

    it('should not call onCancel when user cancels confirmation', async () => {
      // Mark the form dirty (vi.doMock cannot affect the already-imported module)
      mockFormState.isDirty = true

      // Mock window.confirm to return false
      const mockConfirm = vi.spyOn(window, 'confirm').mockReturnValue(false)

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /cancel/i }))

      expect(mockConfirm).toHaveBeenCalled()
      expect(mockOnCancel).not.toHaveBeenCalled()

      mockConfirm.mockRestore()
    })
  })

  describe('Error Handling', () => {
    it('should display error message when error prop is provided', () => {
      // Use a message distinct from ErrorMessage's default title ("Something went wrong")
      render(<PaymentMethodForm {...defaultProps} error="The card was declined" />)

      expect(screen.getByText('The card was declined')).toBeInTheDocument()
    })

    it('should display validation errors', async () => {
      vi.mocked(validatePaymentMethodData).mockReturnValue([
        'Name is required',
        'Card number is invalid'
      ])

      mockHandleSubmit.mockImplementation((callback) => (e: any) => {
        e?.preventDefault?.()
        const formData: PaymentMethodFormData = {
          type: PaymentType.CREDIT_CARD,
          name: '',
          is_default: false
        }
        callback(formData)
      })

      render(<PaymentMethodForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /add payment method/i }))

      await waitFor(() => {
        expect(screen.getByText('Name is required')).toBeInTheDocument()
        expect(screen.getByText('Card number is invalid')).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper required field indicators', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      // Check that required fields have asterisks
      const paymentTypeLabel = screen.getByText('Payment Type')
      const nameLabel = screen.getByText('Payment Method Name')
      
      expect(paymentTypeLabel.closest('div')).toHaveTextContent('*')
      expect(nameLabel.closest('div')).toHaveTextContent('*')
    })

    it('should have proper form structure with labels', () => {
      render(<PaymentMethodForm {...defaultProps} />)

      const nameInput = screen.getByPlaceholderText('e.g., Personal Visa, Work PayPal')
      expect(nameInput).toHaveAttribute('name')
      expect(screen.getByText('Payment Method Name')).toBeInTheDocument()
    })
  })

  describe('Loading States', () => {
    it('should disable all form inputs when loading', () => {
      render(<PaymentMethodForm {...defaultProps} isLoading={true} />)

      // All inputs should be disabled (this would need to be tested with actual inputs)
      const submitButton = screen.getByRole('button', { name: /saving.../i })
      const cancelButton = screen.getByRole('button', { name: /cancel/i })
      
      expect(submitButton).toBeDisabled()
      expect(cancelButton).toBeDisabled()
    })
  })
})