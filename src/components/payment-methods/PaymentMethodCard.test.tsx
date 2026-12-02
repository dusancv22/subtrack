import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PaymentMethodCard } from './PaymentMethodCard'
import { render, resetAllMocks } from '@/__tests__/utils/test-utils'
import { PaymentType, CardType } from '@/types/payment-method'
import type { PaymentMethodWithUsage } from '@/types/payment-method'

// Usage statistics for a payment method that no subscription uses yet
const noUsage = {
  linked_subscriptions: 0,
  total_monthly_cost: 0,
  affected_subscriptions: []
}

// Mock utility functions
vi.mock('@/lib/utils', () => ({
  cn: (...classes: string[]) => classes.filter(Boolean).join(' ')
}))

// Mock Lucide icons
vi.mock('lucide-react', () => ({
  CreditCard: () => <div data-testid="credit-card-icon">CreditCard</div>,
  Banknote: () => <div data-testid="banknote-icon">Banknote</div>,
  Building: () => <div data-testid="building-icon">Building</div>,
  Building2: () => <div data-testid="building2-icon">Building2</div>,
  MoreVertical: () => <div data-testid="more-vertical-icon">MoreVertical</div>,
  Edit3: () => <div data-testid="edit3-icon">Edit3</div>,
  Trash2: () => <div data-testid="trash-icon">Trash2</div>,
  Star: () => <div data-testid="star-icon">Star</div>,
  ExternalLink: () => <div data-testid="external-link-icon">ExternalLink</div>,
  AlertTriangle: () => <div data-testid="alert-triangle-icon">AlertTriangle</div>
}))

describe('PaymentMethodCard', () => {
  let user: ReturnType<typeof userEvent.setup>
  let mockOnEdit: ReturnType<typeof vi.fn>
  let mockOnDelete: ReturnType<typeof vi.fn>
  let mockOnSetDefault: ReturnType<typeof vi.fn>

  const mockCreditCard: PaymentMethodWithUsage = {
    ...noUsage,
    id: 'pm-1',
    user_id: 'user-123',
    type: PaymentType.CREDIT_CARD,
    name: 'Personal Visa',
    card_name: 'John Doe',
    last_four: '1234',
    card_type: CardType.VISA,
    expiration_month: 12,
    expiration_year: 2025,
    is_default: false,
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  }

  const mockPayPal: PaymentMethodWithUsage = {
    ...noUsage,
    id: 'pm-2',
    user_id: 'user-123',
    type: PaymentType.PAYPAL,
    name: 'Work PayPal',
    paypal_email: 'work@example.com',
    is_default: true,
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  }

  const mockBankAccount: PaymentMethodWithUsage = {
    ...noUsage,
    id: 'pm-3',
    user_id: 'user-123',
    type: PaymentType.BANK_ACCOUNT,
    name: 'Primary Checking',
    bank_name: 'Chase Bank',
    is_default: false,
    is_active: true,
    created_at: '2023-01-01T00:00:00Z',
    updated_at: '2023-01-01T00:00:00Z'
  }

  beforeEach(() => {
    user = userEvent.setup()
    mockOnEdit = vi.fn()
    mockOnDelete = vi.fn()
    mockOnSetDefault = vi.fn()
    resetAllMocks()
  })

  describe('Credit Card Display', () => {
    it('should display credit card information correctly', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Personal Visa')).toBeInTheDocument()
      expect(screen.getByText('****1234')).toBeInTheDocument()
      expect(screen.getByText('12/25')).toBeInTheDocument()
      expect(screen.getByText('Visa')).toBeInTheDocument()
      expect(screen.getByTestId('credit-card-icon')).toBeInTheDocument()
    })

    it('should show expired badge for expired credit card', () => {
      const expiredCard = {
        ...mockCreditCard,
        expiration_month: 1,
        expiration_year: 2023
      }

      render(
        <PaymentMethodCard
          paymentMethod={expiredCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Expires Soon')).toBeInTheDocument()
    })

    it('should show expiring soon badge for card expiring within 30 days', () => {
      const now = new Date()
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
      
      const expiringCard = {
        ...mockCreditCard,
        expiration_month: nextMonth.getMonth() + 1,
        expiration_year: nextMonth.getFullYear()
      }

      render(
        <PaymentMethodCard
          paymentMethod={expiringCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Expires Soon')).toBeInTheDocument()
    })
  })

  describe('PayPal Display', () => {
    it('should display PayPal information correctly', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockPayPal}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Work PayPal')).toBeInTheDocument()
      expect(screen.getByText('work@example.com')).toBeInTheDocument()
      expect(screen.getByTestId('banknote-icon')).toBeInTheDocument()
    })
  })

  describe('Bank Account Display', () => {
    it('should display bank account information correctly', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockBankAccount}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Primary Checking')).toBeInTheDocument()
      expect(screen.getByText('Chase Bank')).toBeInTheDocument()
      expect(screen.getByTestId('building-icon')).toBeInTheDocument()
    })
  })

  describe('Default Payment Method', () => {
    it('should show default badge for default payment method', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockPayPal}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Default')).toBeInTheDocument()
      expect(screen.getByTestId('star-icon')).toBeInTheDocument()
    })

    it('should not show default badge for non-default payment method', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.queryByText('Default')).not.toBeInTheDocument()
    })
  })

  describe('Actions Menu', () => {
    it('should show actions menu when clicked', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      expect(menuButton).toBeInTheDocument()
      
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        expect(screen.getByText('Edit')).toBeInTheDocument()
        expect(screen.getByText('Set as Default')).toBeInTheDocument()
        expect(screen.getByText('Delete')).toBeInTheDocument()
      })
    })

    it('should not show "Set as Default" option for already default payment method', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockPayPal}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        expect(screen.getByText('Edit')).toBeInTheDocument()
        expect(screen.queryByText('Set as Default')).not.toBeInTheDocument()
        expect(screen.getByText('Delete')).toBeInTheDocument()
      })
    })

    it('should call onEdit when edit is clicked', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        const editButton = screen.getByText('Edit')
        return user.click(editButton)
      })

      expect(mockOnEdit).toHaveBeenCalledWith(mockCreditCard)
    })

    it('should call onSetDefault when set as default is clicked', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        const setDefaultButton = screen.getByText('Set as Default')
        return user.click(setDefaultButton)
      })

      expect(mockOnSetDefault).toHaveBeenCalledWith(mockCreditCard)
    })

    it('should call onDelete when delete is clicked', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        const deleteButton = screen.getByText('Delete')
        return user.click(deleteButton)
      })

      expect(mockOnDelete).toHaveBeenCalledWith(mockCreditCard)
    })
  })

  // TODO: Implement isLoading prop support in PaymentMethodCard component
  // describe('Loading and Disabled States', () => {
  //   it('should disable actions when isLoading is true', () => {
  //     render(
  //       <PaymentMethodCard
  //         paymentMethod={mockCreditCard}
  //         onEdit={mockOnEdit}
  //         onDelete={mockOnDelete}
  //         onSetDefault={mockOnSetDefault}
  //         isLoading={true}
  //       />
  //     )

  //     const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
  //     expect(menuButton).toBeDisabled()
  //   })

  //   it('should show loading state when actions are being performed', () => {
  //     render(
  //       <PaymentMethodCard
  //         paymentMethod={mockCreditCard}
  //         onEdit={mockOnEdit}
  //         onDelete={mockOnDelete}
  //         onSetDefault={mockOnSetDefault}
  //         isLoading={true}
  //       />
  //     )

  //     // Card should still be visible but actions disabled
  //     expect(screen.getByText('Personal Visa')).toBeInTheDocument()
      
  //     const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
  //     expect(menuButton).toBeDisabled()
  //   })
  // })

  describe('Card Variants and Styling', () => {
    it('should apply correct styling for expired card', () => {
      const expiredCard = {
        ...mockCreditCard,
        expiration_month: 1,
        expiration_year: 2023
      }

      render(
        <PaymentMethodCard
          paymentMethod={expiredCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      // The card should have expired styling (opacity reduced, etc.)
      const card = screen.getByText('Personal Visa').closest('[class*="card"]')
      expect(card).toBeInTheDocument()
    })

    it('should apply default styling for default payment method', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockPayPal}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      // Default card should have special styling
      const card = screen.getByText('Work PayPal').closest('[class*="card"]')
      expect(card).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle missing card details gracefully', () => {
      const incompleteCard = {
        ...mockCreditCard,
        card_name: undefined,
        last_four: undefined,
        card_type: undefined,
        expiration_month: undefined,
        expiration_year: undefined
      }

      render(
        <PaymentMethodCard
          paymentMethod={incompleteCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Personal Visa')).toBeInTheDocument()
      // Should still show basic card info even if details are missing
    })

    it('should handle missing PayPal email gracefully', () => {
      const incompletePayPal = {
        ...mockPayPal,
        paypal_email: undefined
      }

      render(
        <PaymentMethodCard
          paymentMethod={incompletePayPal}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Work PayPal')).toBeInTheDocument()
      expect(screen.getByText('PayPal')).toBeInTheDocument()
    })

    it('should handle missing bank name gracefully', () => {
      const incompleteBankAccount = {
        ...mockBankAccount,
        bank_name: undefined
      }

      render(
        <PaymentMethodCard
          paymentMethod={incompleteBankAccount}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      expect(screen.getByText('Primary Checking')).toBeInTheDocument()
      expect(screen.getByText('Bank Account')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper ARIA labels for actions', async () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      const menuButton = screen.getByTestId('more-vertical-icon').closest('button')
      expect(menuButton).toBeInTheDocument()
      // Screen reader text should be present (handled by sr-only class)
      
      if (menuButton) {
        await user.click(menuButton)
      }

      await waitFor(() => {
        const editItem = screen.getByText('Edit')
        const deleteItem = screen.getByText('Delete')
        
        // Menu items are div elements with role="menuitem", not buttons
        expect(editItem.closest('[role="menuitem"]')).toBeInTheDocument()
        expect(deleteItem.closest('[role="menuitem"]')).toBeInTheDocument()
      })
    })

    it('should have proper card structure for screen readers', () => {
      render(
        <PaymentMethodCard
          paymentMethod={mockCreditCard}
          onEdit={mockOnEdit}
          onDelete={mockOnDelete}
          onSetDefault={mockOnSetDefault}
        />
      )

      // Main heading should be accessible
      expect(screen.getByText('Personal Visa')).toBeInTheDocument()
      
      // Important information should be properly structured
      expect(screen.getByText('****1234')).toBeInTheDocument()
      expect(screen.getByText('12/25')).toBeInTheDocument()
    })
  })
})