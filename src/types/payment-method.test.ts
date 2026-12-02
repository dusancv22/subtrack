import { describe, it, expect } from 'vitest'
import {
  PaymentType,
  CardType,
  isCardType,
  isPayPalType,
  isBankAccountType,
  getPaymentMethodDisplayName,
  getExpirationWarningLevel,
  formatExpirationDate,
  PAYMENT_TYPE_OPTIONS,
  CARD_TYPE_OPTIONS,
  MONTH_OPTIONS,
  YEAR_OPTIONS
} from './payment-method'
import type { PaymentMethod } from './payment-method'

describe('Payment Method Types and Utilities', () => {
  describe('Type Guards', () => {
    describe('isCardType', () => {
      it('should return true for credit card types', () => {
        expect(isCardType(PaymentType.CREDIT_CARD)).toBe(true)
        expect(isCardType(PaymentType.DEBIT_CARD)).toBe(true)
      })

      it('should return false for non-card types', () => {
        expect(isCardType(PaymentType.PAYPAL)).toBe(false)
        expect(isCardType(PaymentType.BANK_ACCOUNT)).toBe(false)
        expect(isCardType(PaymentType.CRYPTO)).toBe(false)
        expect(isCardType(PaymentType.OTHER)).toBe(false)
      })
    })

    describe('isPayPalType', () => {
      it('should return true for PayPal type', () => {
        expect(isPayPalType(PaymentType.PAYPAL)).toBe(true)
      })

      it('should return false for non-PayPal types', () => {
        expect(isPayPalType(PaymentType.CREDIT_CARD)).toBe(false)
        expect(isPayPalType(PaymentType.DEBIT_CARD)).toBe(false)
        expect(isPayPalType(PaymentType.BANK_ACCOUNT)).toBe(false)
        expect(isPayPalType(PaymentType.CRYPTO)).toBe(false)
        expect(isPayPalType(PaymentType.OTHER)).toBe(false)
      })
    })

    describe('isBankAccountType', () => {
      it('should return true for bank account type', () => {
        expect(isBankAccountType(PaymentType.BANK_ACCOUNT)).toBe(true)
      })

      it('should return false for non-bank account types', () => {
        expect(isBankAccountType(PaymentType.CREDIT_CARD)).toBe(false)
        expect(isBankAccountType(PaymentType.DEBIT_CARD)).toBe(false)
        expect(isBankAccountType(PaymentType.PAYPAL)).toBe(false)
        expect(isBankAccountType(PaymentType.CRYPTO)).toBe(false)
        expect(isBankAccountType(PaymentType.OTHER)).toBe(false)
      })
    })
  })

  describe('Payment Method Display', () => {
    describe('getPaymentMethodDisplayName', () => {
      it('should format credit card display name correctly', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-1',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Personal Visa',
          card_type: 'Visa',
          last_four: '1234',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('Visa ****1234')
      })

      it('should format PayPal display name correctly', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-2',
          user_id: 'user-123',
          type: PaymentType.PAYPAL,
          name: 'Work PayPal',
          paypal_email: 'work@example.com',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('work@example.com')
      })

      it('should format bank account display name correctly', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-3',
          user_id: 'user-123',
          type: PaymentType.BANK_ACCOUNT,
          name: 'Primary Checking',
          bank_name: 'Chase Bank',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('Chase Bank')
      })

      it('should fallback to name for unknown types', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-4',
          user_id: 'user-123',
          type: PaymentType.OTHER,
          name: 'Custom Payment',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('Custom Payment')
      })

      it('should handle missing card details', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-5',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Card without details',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('undefined ****undefined')
      })

      it('should handle missing PayPal email', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-6',
          user_id: 'user-123',
          type: PaymentType.PAYPAL,
          name: 'PayPal without email',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('PayPal')
      })

      it('should handle missing bank name', () => {
        const paymentMethod: PaymentMethod = {
          id: 'pm-7',
          user_id: 'user-123',
          type: PaymentType.BANK_ACCOUNT,
          name: 'Bank without name',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getPaymentMethodDisplayName(paymentMethod)).toBe('Bank Account')
      })
    })
  })

  describe('Expiration Warning', () => {
    describe('getExpirationWarningLevel', () => {
      it('should return "none" for non-card payment methods', () => {
        const paypalMethod: PaymentMethod = {
          id: 'pm-1',
          user_id: 'user-123',
          type: PaymentType.PAYPAL,
          name: 'PayPal',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getExpirationWarningLevel(paypalMethod)).toBe('none')
      })

      it('should return "none" for cards without expiration data', () => {
        const cardMethod: PaymentMethod = {
          id: 'pm-2',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Card without expiration',
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getExpirationWarningLevel(cardMethod)).toBe('none')
      })

      it('should return "danger" for cards expiring within 30 days', () => {
        const now = new Date()
        const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
        
        const cardMethod: PaymentMethod = {
          id: 'pm-3',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Expiring Soon',
          expiration_month: nextMonth.getMonth() + 1,
          expiration_year: nextMonth.getFullYear(),
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getExpirationWarningLevel(cardMethod)).toBe('danger')
      })

      it('should return "warning" for cards expiring within 60 days', () => {
        const now = new Date()
        const futureDate = new Date(now.getFullYear(), now.getMonth() + 2, 1)
        
        const cardMethod: PaymentMethod = {
          id: 'pm-4',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Expiring Later',
          expiration_month: futureDate.getMonth() + 1,
          expiration_year: futureDate.getFullYear(),
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getExpirationWarningLevel(cardMethod)).toBe('warning')
      })

      it('should return "none" for cards expiring beyond 60 days', () => {
        const now = new Date()
        const futureDate = new Date(now.getFullYear() + 1, now.getMonth(), 1)
        
        const cardMethod: PaymentMethod = {
          id: 'pm-5',
          user_id: 'user-123',
          type: PaymentType.CREDIT_CARD,
          name: 'Valid Card',
          expiration_month: futureDate.getMonth() + 1,
          expiration_year: futureDate.getFullYear(),
          is_active: true,
          is_default: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z'
        }

        expect(getExpirationWarningLevel(cardMethod)).toBe('none')
      })
    })
  })

  describe('Formatting Utilities', () => {
    describe('formatExpirationDate', () => {
      it('should format valid expiration dates', () => {
        expect(formatExpirationDate(1, 2025)).toBe('01/25')
        expect(formatExpirationDate(12, 2025)).toBe('12/25')
        expect(formatExpirationDate(6, 2024)).toBe('06/24')
      })

      it('should handle missing or invalid input', () => {
        expect(formatExpirationDate(undefined, 2025)).toBe('N/A')
        expect(formatExpirationDate(12, undefined)).toBe('N/A')
        expect(formatExpirationDate(undefined, undefined)).toBe('N/A')
        expect(formatExpirationDate(null, 2025)).toBe('N/A')
        expect(formatExpirationDate(12, null)).toBe('N/A')
      })

      it('should pad single digit months', () => {
        expect(formatExpirationDate(1, 2025)).toBe('01/25')
        expect(formatExpirationDate(9, 2025)).toBe('09/25')
      })

      it('should show only last 2 digits of year', () => {
        expect(formatExpirationDate(1, 2025)).toBe('01/25')
        expect(formatExpirationDate(12, 2030)).toBe('12/30')
        expect(formatExpirationDate(6, 2000)).toBe('06/00')
      })
    })
  })

  describe('Constants and Options', () => {
    describe('PAYMENT_TYPE_OPTIONS', () => {
      it('should contain all payment types with proper labels', () => {
        expect(PAYMENT_TYPE_OPTIONS).toEqual([
          { value: PaymentType.CREDIT_CARD, label: 'Credit Card' },
          { value: PaymentType.DEBIT_CARD, label: 'Debit Card' },
          { value: PaymentType.PAYPAL, label: 'PayPal' },
          { value: PaymentType.BANK_ACCOUNT, label: 'Bank Account' },
          { value: PaymentType.CRYPTO, label: 'Cryptocurrency' },
          { value: PaymentType.OTHER, label: 'Other' }
        ])
      })
    })

    describe('CARD_TYPE_OPTIONS', () => {
      it('should contain all card types with proper labels', () => {
        expect(CARD_TYPE_OPTIONS).toEqual([
          { value: CardType.VISA, label: 'Visa' },
          { value: CardType.MASTERCARD, label: 'Mastercard' },
          { value: CardType.AMEX, label: 'American Express' },
          { value: CardType.DISCOVER, label: 'Discover' },
          { value: CardType.OTHER, label: 'Other' }
        ])
      })
    })

    describe('MONTH_OPTIONS', () => {
      it('should contain 12 months with proper labels', () => {
        expect(MONTH_OPTIONS).toHaveLength(12)
        expect(MONTH_OPTIONS[0]).toEqual({ value: 1, label: '01 - January' })
        expect(MONTH_OPTIONS[11]).toEqual({ value: 12, label: '12 - December' })
      })

      it('should have consecutive month values', () => {
        for (let i = 0; i < 12; i++) {
          expect(MONTH_OPTIONS[i].value).toBe(i + 1)
        }
      })
    })

    describe('YEAR_OPTIONS', () => {
      it('should contain years from current year to 20 years in future', () => {
        const currentYear = new Date().getFullYear()
        expect(YEAR_OPTIONS).toHaveLength(21) // Current year + 20 future years
        expect(YEAR_OPTIONS[0].value).toBe(currentYear)
        expect(YEAR_OPTIONS[20].value).toBe(currentYear + 20)
      })

      it('should have proper year labels', () => {
        const currentYear = new Date().getFullYear()
        expect(YEAR_OPTIONS[0].label).toBe(currentYear.toString())
        expect(YEAR_OPTIONS[1].label).toBe((currentYear + 1).toString())
      })
    })
  })

  describe('Payment Type Enums', () => {
    describe('PaymentType', () => {
      it('should have expected values', () => {
        expect(PaymentType.CREDIT_CARD).toBe('credit_card')
        expect(PaymentType.DEBIT_CARD).toBe('debit_card')
        expect(PaymentType.PAYPAL).toBe('paypal')
        expect(PaymentType.BANK_ACCOUNT).toBe('bank_account')
        expect(PaymentType.CRYPTO).toBe('crypto')
        expect(PaymentType.OTHER).toBe('other')
      })
    })

    describe('CardType', () => {
      it('should have expected values', () => {
        expect(CardType.VISA).toBe('Visa')
        expect(CardType.MASTERCARD).toBe('Mastercard')
        expect(CardType.AMEX).toBe('American Express')
        expect(CardType.DISCOVER).toBe('Discover')
        expect(CardType.OTHER).toBe('Other')
      })
    })
  })

  describe('Edge Cases and Error Handling', () => {
    it('should handle null and undefined inputs gracefully', () => {
      expect(() => isCardType(null as any)).not.toThrow()
      expect(() => isPayPalType(undefined as any)).not.toThrow()
      expect(() => formatExpirationDate(null as any, null as any)).not.toThrow()
    })

    it('should handle boundary conditions for expiration checking', () => {
      const now = new Date()
      const currentMonth = now.getMonth() + 1
      const currentYear = now.getFullYear()

      const cardMethod: PaymentMethod = {
        id: 'pm-test',
        user_id: 'user-123',
        type: PaymentType.CREDIT_CARD,
        name: 'Test Card',
        expiration_month: currentMonth,
        expiration_year: currentYear,
        is_active: true,
        is_default: false,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z'
      }

      // Current month should trigger danger warning (within 30 days)
      expect(getExpirationWarningLevel(cardMethod)).toBe('danger')
    })
  })

  describe('Integration with Real Payment Processing', () => {
    it('should handle common real-world scenarios', () => {
      // Test scenarios that commonly occur in payment processing
      
      // Card with proper formatting
      expect(formatExpirationDate(3, 2025)).toBe('03/25')
      
      // PayPal method display
      const paypalMethod: PaymentMethod = {
        id: 'pm-real',
        user_id: 'user-123',
        type: PaymentType.PAYPAL,
        name: 'Primary PayPal',
        paypal_email: 'user@gmail.com',
        is_active: true,
        is_default: true,
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z'
      }
      
      expect(getPaymentMethodDisplayName(paypalMethod)).toBe('user@gmail.com')
    })

    it('should provide consistent type checking', () => {
      // Test that our type checking utilities work consistently
      const cardTypes = [PaymentType.CREDIT_CARD, PaymentType.DEBIT_CARD]
      const nonCardTypes = [PaymentType.PAYPAL, PaymentType.BANK_ACCOUNT, PaymentType.CRYPTO, PaymentType.OTHER]
      
      cardTypes.forEach(type => {
        expect(isCardType(type)).toBe(true)
      })
      
      nonCardTypes.forEach(type => {
        expect(isCardType(type)).toBe(false)
      })
    })
  })
})