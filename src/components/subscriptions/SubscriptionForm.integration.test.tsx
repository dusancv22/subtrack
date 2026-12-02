import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SubscriptionForm, type SubscriptionFormData, type SubscriptionFormProps } from './SubscriptionForm'
import { render, resetAllMocks } from '@/__tests__/utils/test-utils'

// The form loads payment methods (and embeds the inline payment method modal).
// Keep these tests offline: no saved payment methods, nothing loading.
vi.mock('@/hooks/usePaymentMethods', () => ({
  useAvailablePaymentMethods: () => ({ data: [], isLoading: false, refetch: vi.fn() }),
  useCreatePaymentMethod: () => ({ mutate: vi.fn(), isPending: false }),
}))

// A field error is shown inline under its field (<p>) and repeated in the
// form-level summary list (<li>), so scope error text queries to the inline one.
const inlineError = { selector: 'p' } as const

describe('SubscriptionForm Integration Tests', () => {
  let user: ReturnType<typeof userEvent.setup>
  let mockOnSubmit: ReturnType<typeof vi.fn>
  let mockOnCancel: ReturnType<typeof vi.fn>
  let defaultProps: SubscriptionFormProps

  beforeEach(() => {
    user = userEvent.setup()
    mockOnSubmit = vi.fn().mockResolvedValue(undefined)
    mockOnCancel = vi.fn()
    resetAllMocks()

    defaultProps = {
      onSubmit: mockOnSubmit,
      onCancel: mockOnCancel,
      mode: 'create',
      isLoading: false,
      error: null,
    }
  })

  describe('Form Validation Integration', () => {
    it('should validate form data before submission', async () => {
      const { container } = render(<SubscriptionForm {...defaultProps} />)

      // Submit form without filling required fields. (getByRole('form') only
      // matches forms with an accessible name, which this one does not have.)
      const form = container.querySelector('form')
      expect(form).toBeInTheDocument()
      fireEvent.submit(form!)

      // Should not call onSubmit
      expect(mockOnSubmit).not.toHaveBeenCalled()

      // Should show validation errors
      await waitFor(() => {
        expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
      })
    })

    it('should submit form with valid data', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      // Fill out required fields
      const nameInput = screen.getByLabelText(/subscription name/i)
      const costInput = screen.getByLabelText(/cost/i)

      await user.clear(nameInput)
      await user.type(nameInput, 'Netflix')
      
      await user.clear(costInput)
      await user.type(costInput, '15.99')

      // Submit form
      const submitButton = screen.getByRole('button', { name: /create subscription/i })
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Netflix',
            cost: 15.99,
          })
        )
      })
    })
  })

  describe('Real-time Validation Integration', () => {
    it('should show validation errors on field blur', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      
      // Focus then blur without entering data
      await user.click(nameInput)
      await user.tab()

      await waitFor(() => {
        expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
      })
    })

    it('should clear errors when user starts typing', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      
      // Trigger error
      await user.click(nameInput)
      await user.tab()

      await waitFor(() => {
        expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
      })

      // Start typing to clear error
      await user.click(nameInput)
      await user.type(nameInput, 'N')

      await waitFor(() => {
        expect(screen.queryByText(/please enter a subscription name/i)).not.toBeInTheDocument()
      })
    })
  })

  describe('Form State Integration', () => {
    it('should initialize with provided initial data', () => {
      const initialData: Partial<SubscriptionFormData> = {
        name: 'Spotify',
        cost: 9.99,
        description: 'Music streaming',
      }

      render(<SubscriptionForm {...defaultProps} initialData={initialData} />)

      const nameInput = screen.getByLabelText(/subscription name/i) as HTMLInputElement
      const costInput = screen.getByLabelText(/cost/i) as HTMLInputElement
      const descriptionInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement

      expect(nameInput.value).toBe('Spotify')
      expect(costInput.value).toBe('9.99')
      expect(descriptionInput.value).toBe('Music streaming')
    })

    it('should handle mode changes correctly', () => {
      const { rerender } = render(<SubscriptionForm {...defaultProps} mode="create" />)
      
      expect(screen.getByRole('button', { name: /create subscription/i })).toBeInTheDocument()

      rerender(<SubscriptionForm {...defaultProps} mode="edit" />)
      
      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
    })
  })

  describe('Loading and Error States Integration', () => {
    it('should disable form elements when loading', () => {
      render(<SubscriptionForm {...defaultProps} isLoading={true} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      const submitButton = screen.getByRole('button', { name: /create subscription/i })

      expect(nameInput).toBeDisabled()
      expect(submitButton).toBeDisabled()
    })

    it('should display error message when provided', () => {
      const errorMessage = 'Failed to save subscription'
      render(<SubscriptionForm {...defaultProps} error={errorMessage} />)

      expect(screen.getByText(errorMessage)).toBeInTheDocument()
    })
  })

  describe('Auto-calculation Integration', () => {
    it('should calculate next billing date when billing cycle changes in create mode', async () => {
      render(<SubscriptionForm {...defaultProps} mode="create" />)

      const dateInput = screen.getByLabelText(/next billing date/i) as HTMLInputElement

      // Store original date
      const originalDate = dateInput.value

      // Open the billing cycle select (a Radix UI combobox) and pick "Weekly".
      // Query the option by role: the open Select also renders a hidden native
      // <option> with the same text.
      const billingCycleTrigger = screen.getByLabelText(/billing cycle/i)
      await user.click(billingCycleTrigger)
      await user.click(screen.getByRole('option', { name: 'Weekly' }))

      // The next billing date is recalculated from the new cycle
      await waitFor(() => {
        const newDate = (screen.getByLabelText(/next billing date/i) as HTMLInputElement).value
        expect(newDate).not.toBe(originalDate)
      })
    })
  })

  describe('Form Interaction Integration', () => {
    it('should call onCancel when cancel button is clicked', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const cancelButton = screen.getByRole('button', { name: /cancel/i })
      await user.click(cancelButton)

      expect(mockOnCancel).toHaveBeenCalledTimes(1)
    })

    it('should not render cancel button when onCancel is not provided', () => {
      render(<SubscriptionForm {...defaultProps} onCancel={undefined} />)

      expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
    })
  })
})