/*
 * Payment method integration tests.
 *
 * These render the real components, React Query hooks, service layer and
 * supabase-js client. Only the network is faked: MSW answers the PostgREST
 * requests that supabase-js sends to the test Supabase URL (see `test.env` in
 * the Vitest configs), backed by a small in-memory table so lists refetch the
 * effect of each mutation.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { render } from '../utils/test-utils'
import { PaymentMethodsList } from '@/components/payment-methods/PaymentMethodsList'
import { SubscriptionForm } from '@/components/subscriptions/SubscriptionForm'
import { PaymentType, CardType } from '@/types/payment-method'
import type { PaymentMethod, CreatePaymentMethodDto } from '@/types/payment-method'

// Toasts render through a <Toaster /> that these tests do not mount, so record the calls instead
const { mockToastSuccess, mockToastError, mockToast } = vi.hoisted(() => ({
  mockToastSuccess: vi.fn(),
  mockToastError: vi.fn(),
  mockToast: vi.fn(),
}))

vi.mock('@/hooks', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks')>()),
  toastSuccess: mockToastSuccess,
  toastError: mockToastError,
  useToast: () => ({ toast: mockToast, toasts: [], dismiss: vi.fn() }),
}))

// GroupSelector loads groups for the signed-in user; it is not under test here
vi.mock('@/components/groups/GroupSelector', () => ({
  GroupSelector: ({ value, onChange }: any) => (
    <select
      data-testid="group-selector"
      value={value || ''}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">Personal</option>
      <option value="group-1">Family Group</option>
    </select>
  )
}))

const REST = '*/rest/v1'
const NOW = '2023-01-01T00:00:00Z'
const THIS_YEAR = new Date().getFullYear()
const NEXT_YEAR = THIS_YEAR + 1

interface SubscriptionRow {
  id: string
  name: string
  cost: number
  currency: string
  billing_cycle: 'monthly' | 'yearly' | 'weekly' | 'daily'
  next_billing_date: string
  is_active: boolean
  group_id: string | null
  groups: { name: string } | null
}

// A payment_methods row plus the subscriptions PostgREST embeds for the usage query
type PaymentMethodRow = PaymentMethod & { subscriptions: SubscriptionRow[] }

const subscription = (
  id: string,
  name: string,
  cost: number,
  billing_cycle: SubscriptionRow['billing_cycle'],
  is_active = true
): SubscriptionRow => ({
  id,
  name,
  cost,
  currency: 'USD',
  billing_cycle,
  next_billing_date: '2030-01-01',
  is_active,
  group_id: null,
  groups: null,
})

const initialRows = (): PaymentMethodRow[] => [
  {
    id: 'pm-1',
    user_id: 'user-123',
    type: PaymentType.CREDIT_CARD,
    name: 'Personal Visa',
    card_name: 'John Doe',
    last_four: '1234',
    card_type: CardType.VISA,
    expiration_month: 12,
    expiration_year: NEXT_YEAR,
    paypal_email: null,
    bank_name: null,
    is_default: true,
    is_active: true,
    created_at: NOW,
    updated_at: NOW,
    // 15.99 + 10.00 per month; the inactive subscription must not be counted
    subscriptions: [
      subscription('sub-1', 'Netflix', 15.99, 'monthly'),
      subscription('sub-2', 'Disney+', 10, 'monthly'),
      subscription('sub-3', 'Old Service', 5, 'monthly', false),
    ],
  },
  {
    id: 'pm-2',
    user_id: 'user-123',
    type: PaymentType.PAYPAL,
    name: 'Work PayPal',
    card_name: null,
    last_four: null,
    card_type: null,
    expiration_month: null,
    expiration_year: null,
    paypal_email: 'work@example.com',
    bank_name: null,
    is_default: false,
    is_active: true,
    created_at: NOW,
    updated_at: NOW,
    // 119.88 per year = 9.99 per month
    subscriptions: [subscription('sub-4', 'Adobe', 119.88, 'yearly')],
  },
  {
    id: 'pm-3',
    user_id: 'user-123',
    type: PaymentType.BANK_ACCOUNT,
    name: 'Primary Checking',
    card_name: null,
    last_four: null,
    card_type: null,
    expiration_month: null,
    expiration_year: null,
    paypal_email: null,
    bank_name: 'Chase Bank',
    is_default: false,
    is_active: true,
    created_at: NOW,
    updated_at: NOW,
    subscriptions: [],
  },
]

let rows: PaymentMethodRow[]
let createdBodies: CreatePaymentMethodDto[][]
let patchBodies: Record<string, unknown>[]
let rpcBodies: Record<string, unknown>[]

/** Reads the value of a PostgREST `column=eq.value` filter from a request URL. */
const eqFilter = (url: string, column: string) =>
  new URL(url).searchParams.get(column)?.replace(/^eq\./, '')

const toJsonRow = ({ subscriptions, ...row }: PaymentMethodRow, embedSubscriptions: boolean) =>
  embedSubscriptions ? { ...row, subscriptions } : row

/** MSW handlers that emulate the PostgREST endpoints the payment method service uses. */
const postgrestHandlers = () => [
  // getPaymentMethodsWithUsage (embeds subscriptions) and getAvailablePaymentMethods
  http.get(`${REST}/payment_methods`, ({ request }) => {
    const embed = new URL(request.url).searchParams.get('select')?.includes('subscriptions') ?? false
    return HttpResponse.json(rows.filter((row) => row.is_active).map((row) => toJsonRow(row, embed)))
  }),

  // createPaymentMethod: insert([data]).select('*').single()
  http.post(`${REST}/payment_methods`, async ({ request }) => {
    const body = (await request.json()) as CreatePaymentMethodDto[]
    createdBodies.push(body)
    const row: PaymentMethodRow = {
      id: 'pm-new',
      user_id: 'user-123',
      is_default: false,
      ...body[0],
      is_active: true,
      created_at: NOW,
      updated_at: NOW,
      subscriptions: [],
    }
    rows.push(row)
    return HttpResponse.json(toJsonRow(row, false), { status: 201 })
  }),

  // updatePaymentMethod (returns the row) and the soft delete in deletePaymentMethod (returns nothing)
  http.patch(`${REST}/payment_methods`, async ({ request }) => {
    const changes = (await request.json()) as Partial<PaymentMethodRow>
    patchBodies.push(changes)
    const row = rows.find((r) => r.id === eqFilter(request.url, 'id'))
    if (!row) {
      return HttpResponse.json({ code: 'PGRST116', message: 'No rows found', details: null, hint: null }, { status: 406 })
    }
    Object.assign(row, changes)
    return request.headers.get('Prefer')?.includes('return=representation')
      ? HttpResponse.json(toJsonRow(row, false))
      : new HttpResponse(null, { status: 204 })
  }),

  // deletePaymentMethod first looks for active subscriptions using the method
  http.get(`${REST}/subscriptions`, ({ request }) => {
    const row = rows.find((r) => r.id === eqFilter(request.url, 'payment_method_id'))
    const active = (row?.subscriptions ?? []).filter((s) => s.is_active)
    return HttpResponse.json(active.map(({ id, name }) => ({ id, name })))
  }),

  http.post(`${REST}/rpc/set_default_payment_method`, async ({ request }) => {
    const body = (await request.json()) as { payment_method_uuid: string }
    rpcBodies.push(body)
    rows.forEach((row) => {
      row.is_default = row.id === body.payment_method_uuid
    })
    return HttpResponse.json(true)
  }),

  // Loaded by the list whenever a dialog targets a payment method
  http.post(`${REST}/rpc/get_affected_subscriptions`, () => HttpResponse.json([])),
]

/**
 * Finds a Radix Select trigger by the text it displays (its value or placeholder).
 * role="combobox" does not take its accessible name from content, so the
 * displayed value cannot be matched with getByRole's `name` option.
 */
const getSelectTrigger = (container: HTMLElement, text: string | RegExp) => {
  const trigger = within(container)
    .getAllByRole('combobox')
    .find((el) => (typeof text === 'string' ? el.textContent === text : text.test(el.textContent ?? '')))
  expect(trigger, `Select trigger showing ${text}`).toBeDefined()
  return trigger!
}

/** The card element rendered for a payment method, located by its name heading. */
const getCard = (name: string) => {
  // Card is the shadcn root: <div class="rounded-xl border ...">
  const card = screen.getByRole('heading', { name }).closest<HTMLElement>('div.rounded-xl.border')
  expect(card).not.toBeNull()
  return card!
}

describe('Payment Methods Integration Tests', () => {
  let user: ReturnType<typeof userEvent.setup>

  /** Opens a card's actions menu and picks an item. */
  const chooseCardAction = async (cardName: string, action: string) => {
    await user.click(within(getCard(cardName)).getByRole('button', { name: 'Open menu' }))
    await user.click(await screen.findByRole('menuitem', { name: action }))
  }

  /** Selects an option in a Radix Select identified by its trigger. */
  const selectOption = async (trigger: HTMLElement, option: string) => {
    await user.click(trigger)
    await user.click(await screen.findByRole('option', { name: option }))
  }

  beforeEach(() => {
    user = userEvent.setup()
    rows = initialRows()
    createdBodies = []
    patchBodies = []
    rpcBodies = []
    mockToastSuccess.mockReset()
    mockToastError.mockReset()
    mockToast.mockReset()
    // setup.ts resets MSW handlers after every test
    server.use(...postgrestHandlers())
  })

  describe('Payment Methods List Management', () => {
    it('should display payment methods with usage statistics', async () => {
      render(<PaymentMethodsList />)

      expect(await screen.findByRole('heading', { name: 'Personal Visa' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Work PayPal' })).toBeInTheDocument()

      // Usage is computed by the service from the embedded active subscriptions
      const visa = within(getCard('Personal Visa'))
      expect(visa.getByText('2')).toBeInTheDocument()
      expect(visa.getByText('Subscriptions')).toBeInTheDocument()
      expect(visa.getByText('$25.99')).toBeInTheDocument()
      expect(visa.getByText('Default')).toBeInTheDocument()

      const paypal = within(getCard('Work PayPal'))
      expect(paypal.getByText('1')).toBeInTheDocument()
      expect(paypal.getByText('Subscription')).toBeInTheDocument()
      expect(paypal.getByText('$9.99')).toBeInTheDocument()
    })

    it('should create a new payment method successfully', async () => {
      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Personal Visa' })

      await user.click(screen.getByRole('button', { name: 'Add Payment Method' }))
      const dialog = await screen.findByRole('dialog', { name: 'Add Payment Method' })
      const form = within(dialog)

      await user.type(form.getByPlaceholderText('e.g., Personal Visa, Work PayPal'), 'New Credit Card')
      await user.type(form.getByPlaceholderText('John Doe'), 'Jane Smith')
      await user.type(form.getByPlaceholderText('1234'), '5678')
      // Card type defaults to Visa; pick the expiration date
      await selectOption(getSelectTrigger(dialog, 'Month'), '12 - December')
      await selectOption(getSelectTrigger(dialog, 'Year'), String(NEXT_YEAR))

      await user.click(form.getByRole('button', { name: 'Add Payment Method' }))

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith({
          title: 'Payment method added',
          description: 'Successfully added New Credit Card',
        })
      })
      expect(createdBodies).toEqual([
        [
          {
            type: PaymentType.CREDIT_CARD,
            name: 'New Credit Card',
            is_default: false,
            card_name: 'Jane Smith',
            last_four: '5678',
            card_type: CardType.VISA,
            expiration_month: 12,
            expiration_year: NEXT_YEAR,
          },
        ],
      ])

      // Modal closes and the refetched list shows the new method
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })
      expect(await screen.findByRole('heading', { name: 'New Credit Card' })).toBeInTheDocument()
    })

    it('should edit payment method successfully', async () => {
      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Personal Visa' })

      await chooseCardAction('Personal Visa', 'Edit')

      const dialog = await screen.findByRole('dialog', { name: 'Edit Payment Method' })
      const nameInput = within(dialog).getByDisplayValue('Personal Visa')
      await user.clear(nameInput)
      await user.type(nameInput, 'Updated Personal Visa')
      await user.click(within(dialog).getByRole('button', { name: 'Update Payment Method' }))

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith({
          title: 'Payment method updated',
          description: 'Successfully updated Updated Personal Visa',
        })
      })
      expect(patchBodies).toEqual([
        expect.objectContaining({ name: 'Updated Personal Visa', updated_at: expect.any(String) }),
      ])
      expect(await screen.findByRole('heading', { name: 'Updated Personal Visa' })).toBeInTheDocument()
    })

    it('should set payment method as default successfully', async () => {
      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Work PayPal' })

      await chooseCardAction('Work PayPal', 'Set as Default')

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith({
          title: 'Default payment method updated',
          description: 'Work PayPal is now your default payment method',
        })
      })
      expect(rpcBodies).toEqual([{ payment_method_uuid: 'pm-2' }])

      // After the refetch the badge moves to the new default
      await waitFor(() => {
        expect(within(getCard('Work PayPal')).getByText('Default')).toBeInTheDocument()
      })
      expect(within(getCard('Personal Visa')).queryByText('Default')).not.toBeInTheDocument()
    })

    it('should delete a payment method after confirmation', async () => {
      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Primary Checking' })

      await chooseCardAction('Primary Checking', 'Delete')

      const dialog = await screen.findByRole('dialog', { name: 'Delete Payment Method' })
      expect(within(dialog).getByText('Are you sure you want to delete this payment method?')).toBeInTheDocument()
      await user.click(within(dialog).getByRole('button', { name: 'Delete Payment Method' }))

      await waitFor(() => {
        expect(mockToastSuccess).toHaveBeenCalledWith({
          title: 'Payment method deleted',
          description: 'Successfully deleted Primary Checking',
        })
      })
      // Soft delete
      expect(patchBodies).toEqual([
        { is_active: false, is_default: false, updated_at: expect.any(String) },
      ])
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: 'Primary Checking' })).not.toBeInTheDocument()
      })
    })

    it('should not allow deleting a payment method linked to active subscriptions', async () => {
      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Personal Visa' })

      expect(
        within(getCard('Personal Visa')).getByText(
          'This payment method cannot be deleted while linked to active subscriptions.'
        )
      ).toBeInTheDocument()

      await user.click(within(getCard('Personal Visa')).getByRole('button', { name: 'Open menu' }))
      expect(await screen.findByRole('menuitem', { name: 'Delete' })).toHaveAttribute('aria-disabled', 'true')
    })

    it('should handle deletion errors gracefully', async () => {
      server.use(
        http.patch(`${REST}/payment_methods`, () =>
          HttpResponse.json(
            {
              code: 'P0001',
              message: 'Cannot delete payment method with active subscriptions',
              details: null,
              hint: null,
            },
            { status: 400 }
          )
        )
      )

      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Primary Checking' })

      await chooseCardAction('Primary Checking', 'Delete')
      const dialog = await screen.findByRole('dialog', { name: 'Delete Payment Method' })
      await user.click(within(dialog).getByRole('button', { name: 'Delete Payment Method' }))

      await waitFor(() => {
        expect(mockToastError).toHaveBeenCalledWith({
          title: 'Failed to delete payment method',
          description: 'Cannot delete payment method with active subscriptions',
        })
      })
      expect(mockToastSuccess).not.toHaveBeenCalled()
      // The dialog stays open and the method is still listed
      expect(screen.getByRole('dialog', { name: 'Delete Payment Method' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Primary Checking' })).toBeInTheDocument()
    })
  })

  describe('Inline Payment Method Creation from Subscription Form', () => {
    // Placeholder of the modal's "Name *" input
    const MODAL_NAME_PLACEHOLDER = 'e.g., Personal Visa, Company Card'

    beforeEach(() => {
      // No saved payment methods yet
      rows = []
    })

    it('should create payment method inline during subscription creation', async () => {
      const mockOnSubmit = vi.fn().mockResolvedValue(undefined)

      render(<SubscriptionForm onSubmit={mockOnSubmit} onCancel={vi.fn()} mode="create" />)

      // Fill subscription form
      await user.type(screen.getByLabelText(/subscription name/i), 'Netflix')
      await user.type(screen.getByLabelText(/cost/i), '15.99')

      // With no payment methods the form offers to add one
      await user.click(await screen.findByRole('button', { name: 'Add one now' }))

      const dialog = await screen.findByRole('dialog', { name: 'Add Payment Method' })
      const modal = within(dialog)
      await user.type(modal.getByPlaceholderText(MODAL_NAME_PLACEHOLDER), 'Netflix Card')
      await user.type(modal.getByLabelText('Name on Card *'), 'John Doe')
      await selectOption(modal.getByRole('combobox'), 'Visa')
      await user.type(modal.getByLabelText('Last 4 Digits *'), '1234')
      await user.type(modal.getByLabelText('Expiry Month *'), '12')
      await user.type(modal.getByLabelText('Expiry Year *'), String(NEXT_YEAR))
      await user.click(modal.getByRole('button', { name: 'Add Payment Method' }))

      // Should close modal and show success
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Success',
          description: 'Payment method added successfully',
        })
      })
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      })

      // The new payment method is refetched and selected in the subscription form
      await waitFor(() => {
        expect(getSelectTrigger(document.body, /Netflix Card/)).toBeInTheDocument()
      })

      // Submit subscription form
      await user.click(screen.getByRole('button', { name: /create subscription/i }))

      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Netflix',
            cost: 15.99,
            payment_method_id: 'pm-new'
          })
        )
      })
    })

    it('should create a card when only the fields marked as required are filled', async () => {
      render(<SubscriptionForm onSubmit={vi.fn()} onCancel={vi.fn()} mode="create" />)

      await user.click(await screen.findByRole('button', { name: 'Add one now' }))
      const modal = within(await screen.findByRole('dialog', { name: 'Add Payment Method' }))

      // Every card field the service requires is marked "*", including the last
      // 4 digits and the expiry month and year. The modal's own "Name *" label
      // resolves to the modal's input, not to the subscription name input.
      await user.type(modal.getByLabelText('Name *'), 'Netflix Card')
      await user.type(modal.getByLabelText('Name on Card *'), 'John Doe')
      await selectOption(modal.getByRole('combobox'), 'Visa')
      await user.type(modal.getByLabelText('Last 4 Digits *'), '1234')
      await user.type(modal.getByLabelText('Expiry Month *'), '12')
      await user.type(modal.getByLabelText('Expiry Year *'), String(NEXT_YEAR))
      await user.click(modal.getByRole('button', { name: 'Add Payment Method' }))

      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Success',
          description: 'Payment method added successfully',
        })
      })
    })

    it('should handle inline payment method creation errors', async () => {
      server.use(
        http.post(`${REST}/payment_methods`, () =>
          HttpResponse.json(
            { code: '23514', message: 'Invalid card details', details: null, hint: null },
            { status: 400 }
          )
        )
      )

      render(<SubscriptionForm onSubmit={vi.fn()} onCancel={vi.fn()} mode="create" />)

      await user.click(await screen.findByRole('button', { name: 'Add one now' }))
      const modal = within(await screen.findByRole('dialog', { name: 'Add Payment Method' }))
      await user.type(modal.getByPlaceholderText(MODAL_NAME_PLACEHOLDER), 'Invalid Card')
      await user.type(modal.getByLabelText('Name on Card *'), 'John Doe')
      await selectOption(modal.getByRole('combobox'), 'Visa')
      await user.type(modal.getByLabelText('Last 4 Digits *'), '1234')
      await user.type(modal.getByLabelText('Expiry Month *'), '12')
      await user.type(modal.getByLabelText('Expiry Year *'), String(NEXT_YEAR))
      await user.click(modal.getByRole('button', { name: 'Add Payment Method' }))

      // The modal reports a generic failure (it does not surface the server message)
      await waitFor(() => {
        expect(mockToast).toHaveBeenCalledWith({
          title: 'Error',
          description: 'Failed to add payment method. Please try again.',
          variant: 'destructive',
        })
      })

      // Modal should remain open
      expect(screen.getByRole('dialog', { name: 'Add Payment Method' })).toBeInTheDocument()
    })
  })

  describe('Expiring Payment Methods Detection', () => {
    it('should highlight expiring payment methods in the list', async () => {
      // Expires this month
      rows[0].expiration_month = new Date().getMonth() + 1
      rows[0].expiration_year = THIS_YEAR

      render(<PaymentMethodsList />)
      await screen.findByRole('heading', { name: 'Personal Visa' })

      expect(within(getCard('Personal Visa')).getByText('Expires Soon')).toBeInTheDocument()
      // Cards that are not expiring and non-card methods are not flagged
      expect(within(getCard('Work PayPal')).queryByText('Expires Soon')).not.toBeInTheDocument()
    })
  })

  describe('Error Handling and Edge Cases', () => {
    it('should handle empty payment methods list', async () => {
      rows = []

      render(<PaymentMethodsList />)

      expect(await screen.findByRole('heading', { name: 'No payment methods' })).toBeInTheDocument()
      expect(
        screen.getByText('Add a payment method to track which subscriptions are charged to which accounts.')
      ).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Add Your First Payment Method' })).toBeInTheDocument()
    })

    it('should handle network errors gracefully', async () => {
      server.use(http.get(`${REST}/payment_methods`, () => HttpResponse.error()))

      render(<PaymentMethodsList />)

      expect(await screen.findByText('Failed to load payment methods')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Try Again' })).toBeInTheDocument()
    })

    it('should retry failed requests', async () => {
      let callCount = 0
      server.use(
        http.get(`${REST}/payment_methods`, ({ request }) => {
          callCount++
          if (callCount === 1) {
            return HttpResponse.error()
          }
          const embed = new URL(request.url).searchParams.get('select')?.includes('subscriptions') ?? false
          return HttpResponse.json(rows.map((row) => toJsonRow(row, embed)))
        })
      )

      render(<PaymentMethodsList />)

      await user.click(await screen.findByRole('button', { name: 'Try Again' }))

      expect(await screen.findByRole('heading', { name: 'Personal Visa' })).toBeInTheDocument()
      expect(callCount).toBe(2)
    })
  })
})
