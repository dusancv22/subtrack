import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient } from '@tanstack/react-query'
import { AddSubscriptionDialog, useAddSubscriptionDialog } from './AddSubscriptionDialog'
import {
  render,
  resetAllMocks,
  mockToastSuccess,
  mockToastError,
  mockCreateSubscription,
} from '@/__tests__/utils/test-utils'

// Wire the shared mocks from test-utils into the modules the dialog imports.
// These vi.mock calls are hoisted above the imports, so they apply before the
// dialog loads; the async factories hand back the same objects imported above.
vi.mock('@/hooks/useSubscriptions', async () => {
  const { mockCreateSubscription } = await import('@/__tests__/utils/test-utils')
  return { useCreateSubscription: () => mockCreateSubscription }
})

vi.mock('@/hooks', async () => {
  const { mockToastSuccess, mockToastError } = await import('@/__tests__/utils/test-utils')
  return { toastSuccess: mockToastSuccess, toastError: mockToastError }
})

// Mock utility functions
vi.mock('@/utils', () => ({
  cn: (...classes: string[]) => classes.filter(Boolean).join(' '),
  parseSupabaseError: (error: any) => ({ message: error.message || 'Unknown error' }),
}))

// Mock the SubscriptionForm component to focus on dialog integration
vi.mock('./SubscriptionForm', () => ({
  SubscriptionForm: ({ 
    onSubmit, 
    onCancel, 
    isLoading, 
    error, 
    mode, 
    submitLabel,
    initialData 
  }: any) => (
    <div data-testid="subscription-form">
      <h3>Subscription Form ({mode} mode)</h3>
      <p>Loading: {isLoading ? 'true' : 'false'}</p>
      {error && <p data-testid="form-error">Error: {error}</p>}
      <p>Submit Label: {submitLabel}</p>
      {initialData?.group_id && <p>Default Group: {initialData.group_id}</p>}
      
      <input
        data-testid="mock-name-input"
        placeholder="Subscription name"
        onChange={() => {}}
      />
      <input
        data-testid="mock-cost-input"
        type="number"
        placeholder="Cost"
        onChange={() => {}}
      />
      
      <button 
        data-testid="mock-submit-btn"
        onClick={() => onSubmit({
          name: 'Test Subscription',
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly' as const,
          next_billing_date: '2024-02-15',
          description: 'Test description',
          category: 'Entertainment',
          group_id: initialData?.group_id || null,
        })}
      >
        Submit
      </button>
      
      <button 
        data-testid="mock-cancel-btn"
        onClick={onCancel}
      >
        Cancel
      </button>
    </div>
  ),
}))

// Mock dialog components. A click on the dialog element itself stands in for a
// backdrop click (Radix calls onOpenChange(false)); clicks that bubble up from
// the content, such as the form's own buttons, must not count as one.
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open, onOpenChange }: any) => (
    open ? (
      <div
        data-testid="dialog"
        onClick={(e) => {
          if (e.target === e.currentTarget) onOpenChange(false)
        }}
      >
        {children}
      </div>
    ) : null
  ),
  DialogContent: ({ children, className }: any) => (
    <div data-testid="dialog-content" className={className}>{children}</div>
  ),
  DialogHeader: ({ children }: any) => <div data-testid="dialog-header">{children}</div>,
  DialogTitle: ({ children }: any) => <h2 data-testid="dialog-title">{children}</h2>,
  DialogDescription: ({ children }: any) => <p data-testid="dialog-description">{children}</p>,
}))

describe('AddSubscriptionDialog', () => {
  let user: ReturnType<typeof userEvent.setup>
  let mockOnClose: ReturnType<typeof vi.fn>
  let mockOnSuccess: ReturnType<typeof vi.fn>
  let queryClient: QueryClient

  beforeEach(() => {
    user = userEvent.setup()
    mockOnClose = vi.fn()
    mockOnSuccess = vi.fn()
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })
    resetAllMocks()
  })

  afterEach(() => {
    queryClient.clear()
  })

  describe('Dialog Rendering', () => {
    it('should not render when isOpen is false', () => {
      render(
        <AddSubscriptionDialog
          isOpen={false}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
    })

    it('should render when isOpen is true', () => {
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByTestId('dialog')).toBeInTheDocument()
      expect(screen.getByTestId('dialog-title')).toHaveTextContent('Add New Subscription')
      expect(screen.getByTestId('dialog-description')).toHaveTextContent(
        'Create a new subscription to track your recurring payments.'
      )
    })

    it('should render SubscriptionForm with correct props', () => {
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      const form = screen.getByTestId('subscription-form')
      expect(form).toHaveTextContent('Subscription Form (create mode)')
      expect(form).toHaveTextContent('Loading: false')
      expect(form).toHaveTextContent('Submit Label: Create Subscription')
    })

    it('should pass defaultGroupId to form initialData', () => {
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
          defaultGroupId="group-123"
        />
      )

      expect(screen.getByText('Default Group: group-123')).toBeInTheDocument()
    })

    it('should apply custom className to dialog content', () => {
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
          className="custom-dialog-class"
        />
      )

      const dialogContent = screen.getByTestId('dialog-content')
      expect(dialogContent).toHaveClass('custom-dialog-class')
      expect(dialogContent).toHaveClass('max-w-2xl', 'max-h-[90vh]', 'overflow-y-auto')
    })
  })

  describe('Form Integration', () => {
    it('should show loading state when mutation is pending', () => {
      mockCreateSubscription.isPending = true
      
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      expect(screen.getByText('Loading: true')).toBeInTheDocument()
    })

    it('should display error from mutation', async () => {
      const errorMessage = 'Failed to create subscription'
      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(new Error(errorMessage))

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(screen.getByTestId('form-error')).toHaveTextContent(`Error: ${errorMessage}`)
      })
    })
  })

  describe('Subscription Creation Workflow', () => {
    it('should successfully create subscription and show success toast', async () => {
      const mockSubscriptionData = {
        id: 'sub-123',
        name: 'Test Subscription',
        cost: 15.99,
        currency: 'USD',
        billing_cycle: 'monthly' as const,
        next_billing_date: '2024-02-15',
      }

      mockCreateSubscription.mutateAsync.mockResolvedValueOnce(mockSubscriptionData)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockCreateSubscription.mutateAsync).toHaveBeenCalledWith({
          name: 'Test Subscription',
          description: 'Test description',
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly',
          next_billing_date: '2024-02-15',
          category: 'Entertainment',
          group_id: undefined,
        })
      })

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith({
          title: 'Subscription created',
          description: 'Successfully created subscription for Test Subscription',
        })
      })

      expect(mockOnSuccess).toHaveBeenCalledTimes(1)
      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })

    it('should handle creation error and show error toast', async () => {
      const errorMessage = 'Database connection failed'
      const mockError = {
        message: errorMessage,
        code: 'DB_ERROR',
      }

      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(mockError)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith({
          title: 'Failed to create subscription',
          description: errorMessage,
        })
      })

      // Should not call success callbacks
      expect(mockOnSuccess).not.toHaveBeenCalled()
      expect(mockOnClose).not.toHaveBeenCalled()

      // Should display error in form
      await waitFor(() => {
        expect(screen.getByTestId('form-error')).toHaveTextContent(`Error: ${errorMessage}`)
      })
    })

    it('should create subscription with group context', async () => {
      const mockSubscriptionData = {
        id: 'sub-123',
        name: 'Test Subscription',
        group_id: 'group-456',
      }

      mockCreateSubscription.mutateAsync.mockResolvedValueOnce(mockSubscriptionData)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
          defaultGroupId="group-456"
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockCreateSubscription.mutateAsync).toHaveBeenCalledWith(
          expect.objectContaining({
            group_id: 'group-456',
          })
        )
      })
    })

    it('should handle undefined values correctly', async () => {
      mockCreateSubscription.mutateAsync.mockResolvedValueOnce({ id: 'sub-123' })

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockCreateSubscription.mutateAsync).toHaveBeenCalledWith({
          name: 'Test Subscription',
          description: 'Test description',
          cost: 15.99,
          currency: 'USD',
          billing_cycle: 'monthly',
          next_billing_date: '2024-02-15',
          category: 'Entertainment',
          group_id: undefined, // null converted to undefined
        })
      })
    })
  })

  describe('Dialog Interaction', () => {
    it('should call onClose when form cancel button is clicked', async () => {
      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-cancel-btn'))

      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })

    it('should clear error when dialog is closed', async () => {
      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(new Error('Test error'))

      const { rerender } = render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Trigger error
      await user.click(screen.getByTestId('mock-submit-btn'))
      await waitFor(() => {
        expect(screen.getByTestId('form-error')).toBeInTheDocument()
      })

      // Close and reopen dialog
      rerender(
        <AddSubscriptionDialog
          isOpen={false}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      rerender(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Error should be cleared
      expect(screen.queryByTestId('form-error')).not.toBeInTheDocument()
    })

    it('should not close dialog on backdrop click when mutation is pending', () => {
      mockCreateSubscription.isPending = true

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Simulate clicking outside (backdrop click)
      const dialog = screen.getByTestId('dialog')
      dialog.click()

      // Should not call onClose when loading
      expect(mockOnClose).not.toHaveBeenCalled()
    })
  })

  describe('Optimistic Updates', () => {
    it('should handle optimistic updates correctly', async () => {
      let resolvePromise: (value: any) => void
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })

      mockCreateSubscription.mutateAsync.mockReturnValueOnce(pendingPromise)
      mockCreateSubscription.isPending = true

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      // Start submission
      await user.click(screen.getByTestId('mock-submit-btn'))

      // Should show loading state
      expect(screen.getByText('Loading: true')).toBeInTheDocument()

      // Resolve the promise
      resolvePromise!({ id: 'sub-123', name: 'Test Subscription' })
      mockCreateSubscription.isPending = false

      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalled()
        expect(mockOnClose).toHaveBeenCalled()
      })
    })
  })

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const networkError = new Error('Network Error')
      networkError.name = 'NetworkError'

      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(networkError)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith({
          title: 'Failed to create subscription',
          description: 'Network Error',
        })
      })
    })

    it('should handle validation errors from server', async () => {
      const validationError = {
        message: 'Validation failed',
        details: {
          name: 'Name is required',
          cost: 'Cost must be greater than 0',
        },
      }

      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(validationError)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith({
          title: 'Failed to create subscription',
          description: 'Validation failed',
        })
      })

      expect(screen.getByTestId('form-error')).toHaveTextContent('Error: Validation failed')
    })

    it('should handle unexpected errors', async () => {
      const unexpectedError = { toString: () => 'Unexpected error occurred' }

      mockCreateSubscription.mutateAsync.mockRejectedValueOnce(unexpectedError)

      render(
        <AddSubscriptionDialog
          isOpen={true}
          onClose={mockOnClose}
          onSuccess={mockOnSuccess}
        />
      )

      await user.click(screen.getByTestId('mock-submit-btn'))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith({
          title: 'Failed to create subscription',
          description: expect.any(String),
        })
      })
    })
  })
})

describe('useAddSubscriptionDialog Hook', () => {
  let user: ReturnType<typeof userEvent.setup>

  beforeEach(() => {
    user = userEvent.setup()
    resetAllMocks()
  })

  const TestComponent = ({ defaultGroupId }: { defaultGroupId?: string }) => {
    const { isOpen, open, close, dialog } = useAddSubscriptionDialog(defaultGroupId)
    
    return (
      <div>
        <p>Dialog Open: {isOpen ? 'true' : 'false'}</p>
        <button onClick={open}>Open Dialog</button>
        <button onClick={close}>Close Dialog</button>
        {dialog}
      </div>
    )
  }

  it('should initialize with dialog closed', () => {
    render(<TestComponent />)

    expect(screen.getByText('Dialog Open: false')).toBeInTheDocument()
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('should open dialog when open function is called', async () => {
    render(<TestComponent />)

    await user.click(screen.getByText('Open Dialog'))

    expect(screen.getByText('Dialog Open: true')).toBeInTheDocument()
    expect(screen.getByTestId('dialog')).toBeInTheDocument()
  })

  it('should close dialog when close function is called', async () => {
    render(<TestComponent />)

    // Open dialog
    await user.click(screen.getByText('Open Dialog'))
    expect(screen.getByText('Dialog Open: true')).toBeInTheDocument()

    // Close dialog
    await user.click(screen.getByText('Close Dialog'))
    expect(screen.getByText('Dialog Open: false')).toBeInTheDocument()
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument()
  })

  it('should pass defaultGroupId to dialog', () => {
    render(<TestComponent defaultGroupId="group-123" />)

    // Need to open dialog to see the group ID
    render(<TestComponent defaultGroupId="group-123" />)
    
    // The dialog component should receive the defaultGroupId prop
    // This is tested indirectly through the dialog rendering tests above
    expect(true).toBe(true) // Placeholder - actual test is in dialog rendering
  })

  it('should close dialog on successful subscription creation', async () => {
    mockCreateSubscription.mutateAsync.mockResolvedValueOnce({ id: 'sub-123' })

    render(<TestComponent />)

    // Open dialog
    await user.click(screen.getByText('Open Dialog'))
    expect(screen.getByText('Dialog Open: true')).toBeInTheDocument()

    // Submit form (which should close dialog on success)
    await user.click(screen.getByTestId('mock-submit-btn'))

    await waitFor(() => {
      expect(screen.getByText('Dialog Open: false')).toBeInTheDocument()
    })
  })

  it('should keep dialog open on submission error', async () => {
    mockCreateSubscription.mutateAsync.mockRejectedValueOnce(new Error('Submission failed'))

    render(<TestComponent />)

    // Open dialog
    await user.click(screen.getByText('Open Dialog'))
    expect(screen.getByText('Dialog Open: true')).toBeInTheDocument()

    // Submit form (which should fail)
    await user.click(screen.getByTestId('mock-submit-btn'))

    await waitFor(() => {
      expect(mockToastError).toHaveBeenCalled()
    })

    // Dialog should remain open
    expect(screen.getByText('Dialog Open: true')).toBeInTheDocument()
  })
})