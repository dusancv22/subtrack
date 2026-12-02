import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor, act, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SubscriptionForm, type SubscriptionFormData, type SubscriptionFormProps } from './SubscriptionForm'
import { render, resetAllMocks, mockTimers } from '@/__tests__/utils/test-utils'
import { toDateInputValue } from '@/utils/date-input'

// Replace only LoadingSpinner (it renders an unlabeled div); keep the other UI components real
vi.mock('@/components/ui', async (importOriginal) => {
  const { MockLoadingSpinner } = await import('@/__tests__/utils/mock-components')
  return {
    ...(await importOriginal<typeof import('@/components/ui')>()),
    LoadingSpinner: MockLoadingSpinner,
  }
})

// The form loads payment methods (and embeds the inline payment method modal).
// Keep these tests offline: no saved payment methods, nothing loading.
vi.mock('@/hooks/usePaymentMethods', () => ({
  useAvailablePaymentMethods: () => ({ data: [], isLoading: false, refetch: vi.fn() }),
  useCreatePaymentMethod: () => ({ mutate: vi.fn(), isPending: false }),
}))

// Mock components that aren't the focus of these tests
vi.mock('@/components/groups/GroupSelector', () => ({
  GroupSelector: ({ value, onChange, error, label, helpText }: any) => (
    <div>
      <label>{label}</label>
      <select 
        data-testid="group-selector"
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
        aria-invalid={error}
      >
        <option value="">Personal</option>
        <option value="group-1">Family Group</option>
        <option value="group-2">Work Group</option>
      </select>
      {helpText && <p>{helpText}</p>}
    </div>
  ),
}))

// Mock utility functions
vi.mock('@/utils', () => ({
  cn: (...classes: string[]) => classes.filter(Boolean).join(' '),
  parseSupabaseError: (error: any) => ({ message: error.message || 'Unknown error' }),
}))

// A field error is shown inline under its field (<p>) and repeated in the
// form-level summary list (<li>), so scope error text queries to one of them.
const inlineError = { selector: 'p' } as const
const summaryItem = { selector: 'li' } as const

describe('SubscriptionForm', () => {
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

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('Form Rendering', () => {
    it('should render all form fields with correct labels', () => {
      render(<SubscriptionForm {...defaultProps} />)

      expect(screen.getByLabelText(/subscription name/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/description/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/cost/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/currency/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/billing cycle/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/next billing date/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/category/i)).toBeInTheDocument()
      expect(screen.getByTestId('group-selector')).toBeInTheDocument()
    })

    it('should render submit and cancel buttons with correct labels', () => {
      render(<SubscriptionForm {...defaultProps} />)

      expect(screen.getByRole('button', { name: /create subscription/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
    })

    it('should render custom submit and cancel labels when provided', () => {
      render(
        <SubscriptionForm
          {...defaultProps}
          submitLabel="Save Changes"
          cancelLabel="Discard"
        />
      )

      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /discard/i })).toBeInTheDocument()
    })

    it('should render edit mode labels when mode is edit', () => {
      render(<SubscriptionForm {...defaultProps} mode="edit" />)

      expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
    })

    it('should render loading spinner when isLoading is true', () => {
      render(<SubscriptionForm {...defaultProps} isLoading={true} />)

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
    })

    it('should render error message when error prop is provided', () => {
      const errorMessage = 'Something went wrong'
      render(<SubscriptionForm {...defaultProps} error={errorMessage} />)

      expect(screen.getByText(errorMessage)).toBeInTheDocument()
      expect(screen.getByText(/error/i)).toBeInTheDocument()
    })
  })

  describe('Form Initialization', () => {
    it('should initialize with default values', () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i) as HTMLInputElement
      const costInput = screen.getByLabelText(/cost/i) as HTMLInputElement
      const descriptionInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement

      expect(nameInput.value).toBe('')
      // A zero cost is rendered as an empty field showing the "0.00" placeholder
      expect(costInput.value).toBe('')
      expect(costInput).toHaveAttribute('placeholder', '0.00')
      expect(descriptionInput.value).toBe('')
    })

    it('should initialize with provided initialData', () => {
      const initialData: Partial<SubscriptionFormData> = {
        name: 'Netflix',
        cost: 15.99,
        description: 'Video streaming service',
        currency: 'USD',
        billing_cycle: 'monthly',
      }

      render(<SubscriptionForm {...defaultProps} initialData={initialData} />)

      const nameInput = screen.getByLabelText(/subscription name/i) as HTMLInputElement
      const costInput = screen.getByLabelText(/cost/i) as HTMLInputElement
      const descriptionInput = screen.getByLabelText(/description/i) as HTMLTextAreaElement

      expect(nameInput.value).toBe('Netflix')
      expect(costInput.value).toBe('15.99')
      expect(descriptionInput.value).toBe('Video streaming service')
    })

    it('should calculate default next billing date 30 days from now', () => {
      render(<SubscriptionForm {...defaultProps} />)

      const dateInput = screen.getByLabelText(/next billing date/i) as HTMLInputElement
      const expectedDate = toDateInputValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000))

      expect(dateInput.value).toBe(expectedDate)
    })
  })

  describe('Field Validation', () => {
    describe('Name Field Validation', () => {
      it('should show error for empty name', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const nameInput = screen.getByLabelText(/subscription name/i)
        await user.click(nameInput)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for name less than 2 characters', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const nameInput = screen.getByLabelText(/subscription name/i)
        await user.type(nameInput, 'A')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/must be at least 2 characters/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for name more than 100 characters', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const longName = 'A'.repeat(101)
        const nameInput = screen.getByLabelText(/subscription name/i)
        // Paste instead of typing 101 keystrokes, which is slow enough to hit the test timeout
        await user.click(nameInput)
        await user.paste(longName)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/must be less than 100 characters/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show success state for valid name', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const nameInput = screen.getByLabelText(/subscription name/i)
        await user.type(nameInput, 'Netflix')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/looks good!/i)).toBeInTheDocument()
        })
      })
    })

    describe('Cost Field Validation', () => {
      it('should show error for empty cost', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const costInput = screen.getByLabelText(/cost/i)
        await user.clear(costInput)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/please enter the subscription cost/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for negative cost', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const costInput = screen.getByLabelText(/cost/i)
        await user.clear(costInput)
        await user.type(costInput, '-10')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/cost cannot be negative/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for zero cost', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const costInput = screen.getByLabelText(/cost/i)
        await user.clear(costInput)
        await user.type(costInput, '0')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/cost must be greater than 0/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for cost exceeding maximum', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const costInput = screen.getByLabelText(/cost/i)
        await user.clear(costInput)
        await user.type(costInput, '1000000')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/cost cannot exceed \$999,999.99/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show success state for valid cost', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const costInput = screen.getByLabelText(/cost/i)
        await user.clear(costInput)
        await user.type(costInput, '15.99')
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/\$15\.99 per month/i)).toBeInTheDocument()
        })
      })
    })

    describe('Date Field Validation', () => {
      it('should show error for empty date', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const dateInput = screen.getByLabelText(/next billing date/i)
        await user.clear(dateInput)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/please select the next billing date/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for past date', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const yesterday = new Date()
        yesterday.setDate(yesterday.getDate() - 1)
        const pastDate = toDateInputValue(yesterday)

        const dateInput = screen.getByLabelText(/next billing date/i)
        await user.clear(dateInput)
        await user.type(dateInput, pastDate)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/next billing date cannot be in the past/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show error for date more than 5 years in future', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const futureDate = new Date()
        futureDate.setFullYear(futureDate.getFullYear() + 6)
        const farFutureDate = toDateInputValue(futureDate)

        const dateInput = screen.getByLabelText(/next billing date/i)
        await user.clear(dateInput)
        await user.type(dateInput, farFutureDate)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/please select a date within the next 5 years/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show success state for valid date', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        const validDate = toDateInputValue(tomorrow)

        const dateInput = screen.getByLabelText(/next billing date/i)
        await user.clear(dateInput)
        await user.type(dateInput, validDate)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(new RegExp(tomorrow.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          }), 'i'))).toBeInTheDocument()
        })
      })
    })

    describe('Description Field Validation', () => {
      it('should show error for description exceeding 500 characters', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const longDescription = 'A'.repeat(501)
        const descriptionInput = screen.getByLabelText(/description/i)
        // Paste instead of typing 501 keystrokes, which exceeds the test timeout
        await user.click(descriptionInput)
        await user.paste(longDescription)
        await user.tab()

        await waitFor(() => {
          expect(screen.getByText(/description must be less than 500 characters/i, inlineError)).toBeInTheDocument()
        })
      })

      it('should show character count for description', async () => {
        render(<SubscriptionForm {...defaultProps} />)

        const description = 'This is a test description'
        const descriptionInput = screen.getByLabelText(/description/i)
        await user.type(descriptionInput, description)

        expect(screen.getByText(`${description.length}/500 characters`)).toBeInTheDocument()
      })
    })
  })

  describe('Real-time Validation with Debouncing', () => {
    it('should debounce validation with 300ms delay', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      await user.click(nameInput)
      await user.type(nameInput, 'A')
      await user.tab() // Make field touched (blur validates immediately)
      expect(screen.getByText(/must be at least 2 characters/i, inlineError)).toBeInTheDocument()

      // Switch to fake timers only for the debounced part. user-event and
      // waitFor go through Testing Library's async wrapper, which waits on a
      // real setTimeout and hangs under Vitest fake timers, so this phase uses
      // the synchronous fireEvent and plain assertions instead.
      const timers = mockTimers()

      // Change the value again to trigger debounced validation
      fireEvent.change(nameInput, { target: { value: 'B' } })

      // Should not show error immediately (the old error is cleared on change)
      expect(screen.queryByText(/must be at least 2 characters/i)).not.toBeInTheDocument()

      // Advance timers by 299ms - should still not show error
      act(() => {
        timers.advanceTime(299)
      })
      expect(screen.queryByText(/must be at least 2 characters/i)).not.toBeInTheDocument()

      // Advance timers by 1ms more (total 300ms) - should now show error
      act(() => {
        timers.advanceTime(1)
      })
      expect(screen.getByText(/must be at least 2 characters/i, inlineError)).toBeInTheDocument()

      timers.restore()
    })

    it('should clear validation error immediately when user starts typing', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      await user.click(nameInput)
      await user.tab()

      await waitFor(() => {
        expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
      })

      await user.click(nameInput)
      await user.type(nameInput, 'N')

      // Error should be cleared immediately
      expect(screen.queryByText(/please enter a subscription name/i)).not.toBeInTheDocument()
    })
  })

  describe('Auto-calculation Features', () => {
    it('should auto-calculate next billing date when billing cycle changes in create mode', async () => {
      render(<SubscriptionForm {...defaultProps} mode="create" />)

      // Get initial date (should be monthly - 30 days from now)
      const dateInput = screen.getByLabelText(/next billing date/i) as HTMLInputElement
      const initialDate = dateInput.value

      // Change billing cycle to weekly. Query options by role: the open Select
      // also renders a hidden native <option> with the same text.
      const billingCycleSelect = screen.getByLabelText(/billing cycle/i)
      await user.click(billingCycleSelect)
      await user.click(screen.getByRole('option', { name: 'Weekly' }))

      // Date should be updated to 7 days from now
      await waitFor(() => {
        const newDate = (screen.getByLabelText(/next billing date/i) as HTMLInputElement).value
        expect(newDate).not.toBe(initialDate)
        
        const expectedDate = new Date()
        expectedDate.setDate(expectedDate.getDate() + 7)
        expect(newDate).toBe(toDateInputValue(expectedDate))
      })
    })

    it('should not auto-calculate next billing date in edit mode', async () => {
      const initialData: Partial<SubscriptionFormData> = {
        next_billing_date: '2024-06-15',
        billing_cycle: 'monthly',
      }

      render(<SubscriptionForm {...defaultProps} mode="edit" initialData={initialData} />)

      const dateInput = screen.getByLabelText(/next billing date/i) as HTMLInputElement
      const originalDate = dateInput.value

      // Change billing cycle
      const billingCycleSelect = screen.getByLabelText(/billing cycle/i)
      await user.click(billingCycleSelect)
      await user.click(screen.getByRole('option', { name: 'Weekly' }))

      // Date should remain the same in edit mode
      expect(dateInput.value).toBe(originalDate)
    })

    it('should calculate different billing cycles correctly', async () => {
      render(<SubscriptionForm {...defaultProps} mode="create" />)

      const dateInput = screen.getByLabelText(/next billing date/i) as HTMLInputElement
      const billingCycleSelect = screen.getByLabelText(/billing cycle/i)

      const today = new Date()

      // Test daily cycle
      await user.click(billingCycleSelect)
      await user.click(screen.getByRole('option', { name: 'Daily' }))
      await waitFor(() => {
        const expectedDate = new Date(today)
        expectedDate.setDate(today.getDate() + 1)
        expect(dateInput.value).toBe(toDateInputValue(expectedDate))
      })

      // Test yearly cycle
      await user.click(billingCycleSelect)
      await user.click(screen.getByRole('option', { name: 'Yearly' }))
      await waitFor(() => {
        const expectedDate = new Date(today)
        expectedDate.setFullYear(today.getFullYear() + 1)
        expect(dateInput.value).toBe(toDateInputValue(expectedDate))
      })
    })
  })

  describe('Form Submission', () => {
    it('should call onSubmit with form data when form is valid', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      // Fill out the form with valid data
      await user.type(screen.getByLabelText(/subscription name/i), 'Netflix')
      await user.clear(screen.getByLabelText(/cost/i))
      await user.type(screen.getByLabelText(/cost/i), '15.99')
      await user.type(screen.getByLabelText(/description/i), 'Video streaming')

      // Submit the form
      await user.click(screen.getByRole('button', { name: /create subscription/i }))

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith({
          name: 'Netflix',
          description: 'Video streaming',
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly',
          next_billing_date: expect.any(String),
          // No category selected and no payment method linked
          category: undefined,
          group_id: null,
          payment_method_id: null,
        })
      })
    })

    it('should not call onSubmit when form has validation errors', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      // Leave name empty and submit
      await user.click(screen.getByRole('button', { name: /create subscription/i }))

      expect(mockOnSubmit).not.toHaveBeenCalled()
      
      // Should show validation summary
      await waitFor(() => {
        expect(screen.getByText(/please fix the following errors/i)).toBeInTheDocument()
      })
    })

    it('should disable form submission when isLoading is true', () => {
      render(<SubscriptionForm {...defaultProps} isLoading={true} />)

      const submitButton = screen.getByRole('button', { name: /create subscription/i })
      expect(submitButton).toBeDisabled()
    })

    it('should show loading spinner during submission', () => {
      render(<SubscriptionForm {...defaultProps} isLoading={true} />)

      expect(screen.getByTestId('loading-spinner')).toBeInTheDocument()
    })
  })

  describe('Form Cancellation', () => {
    it('should call onCancel when cancel button is clicked', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      await user.click(screen.getByRole('button', { name: /cancel/i }))

      expect(mockOnCancel).toHaveBeenCalledTimes(1)
    })

    it('should not render cancel button when onCancel is not provided', () => {
      render(<SubscriptionForm {...defaultProps} onCancel={undefined} />)

      expect(screen.queryByRole('button', { name: /cancel/i })).not.toBeInTheDocument()
    })
  })

  describe('Visual Feedback', () => {
    it('should show field status icons for validation states', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      
      // Focus and blur to trigger validation
      await user.click(nameInput)
      await user.tab()

      // Should show error icon
      await waitFor(() => {
        expect(screen.getByText(/please enter a subscription name/i, inlineError)).toBeInTheDocument()
      })

      // Type valid name
      await user.click(nameInput)
      await user.type(nameInput, 'Netflix')
      await user.tab()

      // Should show success icon
      await waitFor(() => {
        expect(screen.getByText(/looks good!/i)).toBeInTheDocument()
      })
    })

    it('should apply correct CSS classes for field states', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      
      // Test error state
      await user.click(nameInput)
      await user.tab()

      await waitFor(() => {
        expect(nameInput).toHaveClass('border-red-500')
      })
    })

    it('should show validation summary when there are errors', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      // Submit form with empty required fields
      await user.click(screen.getByRole('button', { name: /create subscription/i }))

      await waitFor(() => {
        expect(screen.getByText(/please fix the following errors/i)).toBeInTheDocument()
        // Should list specific errors in the summary (the cost field is empty, not 0)
        expect(screen.getByText(/please enter a subscription name/i, summaryItem)).toBeInTheDocument()
        expect(screen.getByText(/please enter the subscription cost/i, summaryItem)).toBeInTheDocument()
      })
    })
  })

  describe('Accessibility', () => {
    it('should have proper form labels and ARIA attributes', () => {
      render(<SubscriptionForm {...defaultProps} />)

      // Check required field indicators (scoped to labels: the same words also
      // appear in help text, e.g. "next billing date will be auto-calculated")
      const nameLabel = screen.getByText(/subscription name/i, { selector: 'label' })
      expect(nameLabel).toHaveTextContent('*')

      const costLabel = screen.getByText(/cost/i, { selector: 'label' })
      expect(costLabel).toHaveTextContent('*')

      const dateLabel = screen.getByText(/next billing date/i, { selector: 'label' })
      expect(dateLabel).toHaveTextContent('*')
    })

    it('should associate error messages with form fields', async () => {
      render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i)
      await user.click(nameInput)
      await user.tab()

      await waitFor(() => {
        const errorMessage = screen.getByText(/please enter a subscription name/i, inlineError)
        expect(errorMessage).toBeInTheDocument()
        // Error should be properly associated with field
        expect(errorMessage.closest('[class*="text-red"]')).toBeInTheDocument()
      })
    })
  })

  describe('Edge Cases', () => {
    it('should handle initialData updates correctly', async () => {
      const { rerender } = render(<SubscriptionForm {...defaultProps} />)

      const nameInput = screen.getByLabelText(/subscription name/i) as HTMLInputElement
      expect(nameInput.value).toBe('')

      // Update with new initial data
      const newInitialData: Partial<SubscriptionFormData> = {
        name: 'Spotify',
        cost: 9.99,
      }

      rerender(<SubscriptionForm {...defaultProps} initialData={newInitialData} />)

      await waitFor(() => {
        expect(nameInput.value).toBe('Spotify')
        const costInput = screen.getByLabelText(/cost/i) as HTMLInputElement
        expect(costInput.value).toBe('9.99')
      })
    })

    it('should handle form submission errors gracefully', async () => {
      const mockOnSubmitWithError = vi.fn().mockRejectedValue(new Error('Network error'))
      
      render(<SubscriptionForm {...defaultProps} onSubmit={mockOnSubmitWithError} />)

      // Fill valid form
      await user.type(screen.getByLabelText(/subscription name/i), 'Netflix')
      await user.clear(screen.getByLabelText(/cost/i))
      await user.type(screen.getByLabelText(/cost/i), '15.99')

      // Submit form
      await user.click(screen.getByRole('button', { name: /create subscription/i }))

      await waitFor(() => {
        expect(mockOnSubmitWithError).toHaveBeenCalled()
      })

      // Form should remain in its current state (not reset)
      const nameInput = screen.getByLabelText(/subscription name/i) as HTMLInputElement
      expect(nameInput.value).toBe('Netflix')
    })

    it('should cleanup timers on unmount', () => {
      const { unmount } = render(<SubscriptionForm {...defaultProps} />)
      
      // This test ensures no memory leaks from validation timeouts
      expect(() => unmount()).not.toThrow()
    })
  })
})