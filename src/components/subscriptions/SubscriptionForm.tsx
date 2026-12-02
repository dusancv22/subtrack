import { useState, useEffect, useCallback } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Input, Label, Button, LoadingSpinner } from '@/components/ui'
import { GroupSelector } from '@/components/groups/GroupSelector'
import { InlinePaymentMethodModal } from '@/components/payment-methods/InlinePaymentMethodModal'
import { BILLING_CYCLES, CURRENCIES, SUBSCRIPTION_CATEGORIES } from '@/constants'
import { cn } from '@/utils'
import { AlertCircle, CheckCircle, DollarSign, CreditCard, Plus } from 'lucide-react'
import { useAvailablePaymentMethods } from '@/hooks/usePaymentMethods'
import { getPaymentMethodDisplayName } from '@/types/payment-method'
import { parseDateInput, toDateInputValue } from '@/utils/date-input'

export interface SubscriptionFormData {
  name: string
  description?: string
  cost: number
  currency: string
  billing_cycle: 'monthly' | 'yearly' | 'weekly' | 'daily'
  next_billing_date: string
  category?: string
  group_id?: string | null
  payment_method_id?: string | null
}

export interface SubscriptionFormProps {
  initialData?: Partial<SubscriptionFormData>
  onSubmit: (data: SubscriptionFormData) => Promise<void>
  onCancel?: () => void
  isLoading?: boolean
  error?: string | null
  mode: 'create' | 'edit'
  submitLabel?: string
  cancelLabel?: string
}

// While editing, cost holds what the user typed ('' when the field is empty), so
// validation can tell a missing cost from a zero cost. It is a number on submit.
type SubscriptionFormState = Omit<SubscriptionFormData, 'cost'> & { cost: number | string }

const initialFormState: SubscriptionFormState = {
  name: '',
  description: '',
  cost: '',
  currency: 'USD',
  billing_cycle: 'monthly',
  next_billing_date: toDateInputValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)), // 30 days from now (local date)
  category: undefined,
  group_id: null,
  payment_method_id: null,
}

export function SubscriptionForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  error,
  mode,
  submitLabel,
  cancelLabel = 'Cancel',
}: SubscriptionFormProps) {
  const [formData, setFormData] = useState<SubscriptionFormState>({
    ...initialFormState,
    ...initialData,
  })
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [validFields, setValidFields] = useState<Record<string, boolean>>({})
  const [focused, setFocused] = useState<Record<string, boolean>>({})
  const [validationTimeouts, setValidationTimeouts] = useState<Record<string, NodeJS.Timeout>>({})
  const [isPaymentMethodModalOpen, setIsPaymentMethodModalOpen] = useState(false)
  // A payment method created inline, waiting for its option to appear in the list
  const [pendingPaymentMethodId, setPendingPaymentMethodId] = useState<string | null>(null)

  // Payment methods query
  const { data: paymentMethods = [], isLoading: isLoadingPaymentMethods, refetch: refetchPaymentMethods } = useAvailablePaymentMethods()

  // Select an inline-created payment method once the refetched list includes it.
  // Selecting it earlier leaves the Select with a value that has no option.
  useEffect(() => {
    if (pendingPaymentMethodId && paymentMethods.some(pm => pm.id === pendingPaymentMethodId)) {
      setFormData(prev => ({ ...prev, payment_method_id: pendingPaymentMethodId }))
      setPendingPaymentMethodId(null)
    }
  }, [paymentMethods, pendingPaymentMethodId])

  // Update form data when initialData changes (for edit mode)
  useEffect(() => {
    if (initialData) {
      setFormData(prev => ({
        ...prev,
        ...initialData,
      }))
    }
  }, [initialData])

  const validateField = (name: string, value: any): string => {
    switch (name) {
      case 'name':
        if (!value || value.trim().length === 0) {
          return 'Please enter a subscription name'
        }
        if (value.trim().length < 2) {
          return 'Subscription name must be at least 2 characters'
        }
        if (value.trim().length > 100) {
          return 'Subscription name must be less than 100 characters'
        }
        return ''
      
      case 'cost':
        if (value === undefined || value === null || value === '') {
          return 'Please enter the subscription cost'
        }
        const costNum = Number(value)
        if (isNaN(costNum)) {
          return 'Please enter a valid number'
        }
        if (costNum < 0) {
          return 'Cost cannot be negative'
        }
        if (costNum === 0) {
          return 'Cost must be greater than 0'
        }
        if (costNum > 999999.99) {
          return 'Cost cannot exceed $999,999.99'
        }
        if (!Number.isFinite(costNum)) {
          return 'Please enter a valid cost amount'
        }
        return ''
      
      case 'next_billing_date':
        if (!value) {
          return 'Please select the next billing date'
        }
        const date = parseDateInput(value)
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        if (isNaN(date.getTime())) {
          return 'Please enter a valid date'
        }
        if (date < today) {
          return 'Next billing date cannot be in the past'
        }
        const oneYearFromNow = new Date(today)
        oneYearFromNow.setFullYear(today.getFullYear() + 5)
        if (date > oneYearFromNow) {
          return 'Please select a date within the next 5 years'
        }
        return ''
      
      case 'description':
        if (value && value.length > 500) {
          return 'Description must be less than 500 characters'
        }
        return ''
      
      default:
        return ''
    }
  }

  // Debounced validation for real-time feedback
  const debouncedValidate = useCallback((name: string, value: any) => {
    // Clear existing timeout
    if (validationTimeouts[name]) {
      clearTimeout(validationTimeouts[name])
    }

    // Set new timeout
    const timeout = setTimeout(() => {
      const error = validateField(name, value)
      setValidationErrors(prev => ({
        ...prev,
        [name]: error,
      }))
      setValidFields(prev => ({
        ...prev,
        [name]: !error && touched[name],
      }))
    }, 300) // 300ms debounce

    setValidationTimeouts(prev => ({
      ...prev,
      [name]: timeout,
    }))
  }, [validationTimeouts, touched])

  // Format currency display
  const formatCurrency = (amount: number, currencyCode: string): string => {
    const currency = CURRENCIES.find(c => c.value === currencyCode)
    const symbol = currency?.symbol || '$'
    
    return new Intl.NumberFormat('en-US', {
      style: 'decimal',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount).replace(/^/, symbol)
  }

  // Auto-calculate next billing date based on billing cycle
  const calculateNextBillingDate = (billingCycle: string, fromDate?: string): string => {
    const baseDate = fromDate ? parseDateInput(fromDate) : new Date()
    const nextDate = new Date(baseDate)
    
    switch (billingCycle) {
      case 'daily':
        nextDate.setDate(baseDate.getDate() + 1)
        break
      case 'weekly':
        nextDate.setDate(baseDate.getDate() + 7)
        break
      case 'monthly':
        nextDate.setMonth(baseDate.getMonth() + 1)
        break
      case 'yearly':
        nextDate.setFullYear(baseDate.getFullYear() + 1)
        break
      default:
        nextDate.setMonth(baseDate.getMonth() + 1) // Default to monthly
    }
    
    return toDateInputValue(nextDate)
  }

  // Handle field focus
  const handleFieldFocus = (name: string) => {
    setFocused(prev => ({
      ...prev,
      [name]: true,
    }))
  }

  const handleFieldChange = (name: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }))

    // Auto-calculate next billing date when billing cycle changes
    if (name === 'billing_cycle' && mode === 'create') {
      const nextBillingDate = calculateNextBillingDate(value)
      setFormData(prev => ({
        ...prev,
        [name]: value,
        next_billing_date: nextBillingDate,
      }))
      
      // Validate the auto-calculated date as well
      if (touched.next_billing_date) {
        debouncedValidate('next_billing_date', nextBillingDate)
      }
    }

    // Clear field-specific errors immediately when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: '',
      }))
    }

    // Real-time validation with debounce for touched fields
    if (touched[name]) {
      debouncedValidate(name, value)
    }
  }

  const handleFieldBlur = (name: string) => {
    setTouched(prev => ({
      ...prev,
      [name]: true,
    }))
    
    setFocused(prev => ({
      ...prev,
      [name]: false,
    }))

    // Validate on blur (immediate, not debounced)
    const value = formData[name as keyof SubscriptionFormState]
    const error = validateField(name, value)
    setValidationErrors(prev => ({
      ...prev,
      [name]: error,
    }))
    setValidFields(prev => ({
      ...prev,
      [name]: !error,
    }))
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}
    let isValid = true

    // Validate all fields
    Object.keys(formData).forEach(key => {
      const error = validateField(key, formData[key as keyof SubscriptionFormState])
      if (error) {
        errors[key] = error
        isValid = false
      }
    })

    setValidationErrors(errors)
    return isValid
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    try {
      // validateForm has checked that cost is a number greater than 0
      await onSubmit({ ...formData, cost: Number(formData.cost) })
    } catch (error) {
      // Error is handled by parent component
    }
  }

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      Object.values(validationTimeouts).forEach(clearTimeout)
    }
  }, [validationTimeouts])

  // Handle payment method creation
  const handlePaymentMethodCreated = async (paymentMethodId: string) => {
    // Auto-selected by the effect above once the refreshed list has rendered
    setPendingPaymentMethodId(paymentMethodId)
    try {
      const result = await refetchPaymentMethods()
      // Stop waiting if the refreshed list does not include the new method
      if (!result?.data?.some(pm => pm.id === paymentMethodId)) {
        setPendingPaymentMethodId(current => (current === paymentMethodId ? null : current))
      }
    } catch (error) {
      console.error('Failed to refresh payment methods:', error)
      setPendingPaymentMethodId(null)
    }
  }

  // Options arrays for selects
  const currencyOptions = CURRENCIES
  const billingCycleOptions = BILLING_CYCLES
  const categoryOptions = SUBSCRIPTION_CATEGORIES

  // Field status icon component
  const FieldStatusIcon = ({ fieldName }: { fieldName: string }) => {
    const hasError = validationErrors[fieldName]
    const isValid = validFields[fieldName]
    const isFocused = focused[fieldName]

    if (hasError) {
      return <AlertCircle className="h-4 w-4 text-red-500" />
    }

    if (isValid && !isFocused) {
      return <CheckCircle className="h-4 w-4 text-emerald-600" />
    }

    return null
  }

  // Enhanced input field styling (focus styling comes from the Input itself)
  const getFieldClassName = (fieldName: string, baseClassName = '') => {
    const hasError = validationErrors[fieldName]

    return cn(
      baseClassName,
      hasError && 'border-red-500 hover:border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20'
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
          <div>
            <h3 className="text-sm font-medium text-red-900">Error</h3>
            <p className="mt-0.5 text-sm text-red-800">{error}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
        {/* Context Selection */}
        <div>
          <GroupSelector
            value={formData.group_id}
            onChange={(groupId) => handleFieldChange('group_id', groupId)}
            includePersonal={true}
            label="Subscription Context"
            helpText="Choose whether this is a personal subscription or shared with a group"
            error={!!validationErrors.group_id}
          />
        </div>

        {/* Payment Method Selection */}
        <div>
          <Label htmlFor="payment_method_id" className="mb-1.5 block">
            Payment Method
          </Label>
          <div className="space-y-2">
            <Select
              value={formData.payment_method_id || 'none'}
              onValueChange={(value) => {
                // Every option has a non-empty value ("none" = no payment method). An empty
                // value comes from Radix's hidden native select when the current value has no
                // rendered option yet, and must not clear the selection.
                if (!value) return
                handleFieldChange('payment_method_id', value === 'none' ? null : value)
              }}
              disabled={isLoading || isLoadingPaymentMethods}
            >
              <SelectTrigger
                id="payment_method_id"
                aria-describedby="payment_method_id-message"
                className={getFieldClassName('payment_method_id')}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <CreditCard className="h-4 w-4 flex-shrink-0 text-slate-400" />
                  <SelectValue placeholder="Select a payment method (optional)" />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500">No payment method</span>
                  </div>
                </SelectItem>
                {paymentMethods.map((paymentMethod) => (
                  <SelectItem key={paymentMethod.id} value={paymentMethod.id}>
                    <div className="flex items-center gap-2">
                      <CreditCard className="h-4 w-4 text-slate-400" />
                      <div className="flex flex-col">
                        <span className="font-medium">{paymentMethod.name}</span>
                        <span className="text-xs text-slate-500">
                          {getPaymentMethodDisplayName(paymentMethod)}
                          {paymentMethod.is_default && (
                            <span className="ml-1 text-blue-600">• Default</span>
                          )}
                        </span>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {paymentMethods.length === 0 && !isLoadingPaymentMethods && (
              <div className="flex items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[13px] text-slate-600">
                <Plus className="h-4 w-4 flex-shrink-0 text-slate-400" />
                <span>No payment methods found. </span>
                <button
                  type="button"
                  className="rounded font-medium text-blue-600 hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setIsPaymentMethodModalOpen(true)}
                >
                  Add one now
                </button>
              </div>
            )}
          </div>
          <FieldMessage
            id="payment_method_id-message"
            error={validationErrors.payment_method_id}
            helper="Link this subscription to a payment method to track which card or account is charged."
          />
        </div>

        {/* Subscription Name */}
        <div className="sm:col-span-2">
          <Label htmlFor="name" className="mb-1.5 block">
            Subscription Name <span className="text-red-600">*</span>
          </Label>
          <div className="relative">
            <Input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => handleFieldChange('name', e.target.value)}
              onBlur={() => handleFieldBlur('name')}
              onFocus={() => handleFieldFocus('name')}
              className={getFieldClassName('name', 'pr-10')}
              placeholder="e.g., Netflix, Spotify, Adobe Creative Cloud"
              disabled={isLoading}
              aria-invalid={!!validationErrors.name || undefined}
              aria-describedby="name-message"
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
              <FieldStatusIcon fieldName="name" />
            </div>
          </div>
          <FieldMessage
            id="name-message"
            error={validationErrors.name}
            success={validFields.name && !validationErrors.name ? 'Looks good!' : undefined}
          />
        </div>

        {/* Description */}
        <div className="sm:col-span-2">
          <Label htmlFor="description" className="mb-1.5 block">
            Description
          </Label>
          <div className="relative">
            <textarea
              id="description"
              value={formData.description || ''}
              onChange={(e) => handleFieldChange('description', e.target.value)}
              onBlur={() => handleFieldBlur('description')}
              onFocus={() => handleFieldFocus('description')}
              rows={3}
              className={getFieldClassName('description',
                'flex min-h-[80px] w-full rounded-lg border border-input bg-white px-3 py-2 pr-10 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] placeholder:text-slate-400 hover:border-slate-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60'
              )}
              placeholder="Optional description or notes about this subscription"
              disabled={isLoading}
              aria-invalid={!!validationErrors.description || undefined}
              aria-describedby="description-message"
            />
            <div className="pointer-events-none absolute right-2.5 top-2.5 flex items-center">
              <FieldStatusIcon fieldName="description" />
            </div>
          </div>
          <div id="description-message" className="mt-1.5 flex min-h-5 items-start justify-between gap-4 text-xs leading-5">
            <div>
              {validationErrors.description && (
                <p className="flex items-center gap-1 text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  {validationErrors.description}
                </p>
              )}
            </div>
            <p className="flex-shrink-0 tabular-nums text-slate-500">
              {(formData.description || '').length}/500 characters
            </p>
          </div>
        </div>

        {/* Cost and Currency */}
        <div>
          <Label htmlFor="cost" className="mb-1.5 block">
            Cost <span className="text-red-600">*</span>
          </Label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <DollarSign className="h-4 w-4 text-slate-400" />
            </div>
            <Input
              type="number"
              id="cost"
              step="0.01"
              min="0"
              max="999999.99"
              value={formData.cost}
              onChange={(e) => handleFieldChange('cost', e.target.value)}
              onBlur={() => handleFieldBlur('cost')}
              onFocus={() => handleFieldFocus('cost')}
              className={getFieldClassName('cost', 'pl-9 pr-10 tabular-nums')}
              placeholder="0.00"
              disabled={isLoading}
              aria-invalid={!!validationErrors.cost || undefined}
              aria-describedby="cost-message"
            />
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
              <FieldStatusIcon fieldName="cost" />
            </div>
          </div>
          <FieldMessage
            id="cost-message"
            error={validationErrors.cost}
            success={validFields.cost && !validationErrors.cost && Number(formData.cost) > 0
              ? `${formatCurrency(Number(formData.cost), formData.currency)} per ${formData.billing_cycle.replace('ly', '')}`
              : undefined}
          />
        </div>

        <div>
          <Label htmlFor="currency" className="mb-1.5 block">Currency</Label>
          <Select value={formData.currency} onValueChange={(value) => handleFieldChange('currency', value)} disabled={isLoading}>
            <SelectTrigger id="currency">
              <SelectValue placeholder="Select currency" />
            </SelectTrigger>
            <SelectContent>
              {currencyOptions.map(currency => (
                <SelectItem key={currency.value} value={currency.value}>
                  {currency.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldMessage />
        </div>

        {/* Billing Cycle */}
        <div>
          <Label htmlFor="billing_cycle" className="mb-1.5 block">Billing Cycle</Label>
          <Select value={formData.billing_cycle} onValueChange={(value) => handleFieldChange('billing_cycle', value as 'monthly' | 'yearly' | 'weekly' | 'daily')} disabled={isLoading}>
            <SelectTrigger
              id="billing_cycle"
              aria-describedby="billing_cycle-message"
              className={getFieldClassName('billing_cycle')}
            >
              <SelectValue placeholder="Select billing cycle" />
            </SelectTrigger>
            <SelectContent>
              {billingCycleOptions.map(cycle => (
                <SelectItem key={cycle.value} value={cycle.value}>
                  {cycle.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldMessage
            id="billing_cycle-message"
            helper={`How often you're charged for this subscription${mode === 'create' ? ' (next billing date will be auto-calculated)' : ''}`}
          />
        </div>

        {/* Next Billing Date */}
        <div>
          <Label htmlFor="next_billing_date" className="mb-1.5 block">
            Next Billing Date <span className="text-red-600">*</span>
          </Label>
          <div className="relative">
            <Input
              type="date"
              id="next_billing_date"
              value={formData.next_billing_date}
              onChange={(e) => handleFieldChange('next_billing_date', e.target.value)}
              onBlur={() => handleFieldBlur('next_billing_date')}
              onFocus={() => handleFieldFocus('next_billing_date')}
              className={getFieldClassName('next_billing_date', 'pr-10 tabular-nums')}
              disabled={isLoading}
              aria-invalid={!!validationErrors.next_billing_date || undefined}
              aria-describedby="next_billing_date-message"
            />
            <div className="pointer-events-none absolute inset-y-0 right-8 flex items-center">
              <FieldStatusIcon fieldName="next_billing_date" />
            </div>
          </div>
          <FieldMessage
            id="next_billing_date-message"
            error={validationErrors.next_billing_date}
            success={validFields.next_billing_date && !validationErrors.next_billing_date
              ? parseDateInput(formData.next_billing_date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })
              : undefined}
            helper={`When you'll be charged next${mode === 'create' ? ' (automatically calculated from billing cycle)' : ''}`}
          />
        </div>

        {/* Category */}
        <div className="sm:col-span-2">
          <Label htmlFor="category" className="mb-1.5 block">Category</Label>
          <Select
            value={formData.category || 'none'}
            onValueChange={(value) => handleFieldChange('category', value === 'none' ? undefined : value)}
            disabled={isLoading}
          >
            <SelectTrigger
              id="category"
              aria-describedby="category-message"
              className={getFieldClassName('category')}
            >
              <SelectValue placeholder="Select category (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No category</SelectItem>
              {categoryOptions.map(category => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldMessage
            id="category-message"
            helper={`Optional: helps organize your subscriptions${formData.category && formData.category !== 'none' ? ` (selected: ${formData.category})` : ''}`}
          />
        </div>
      </div>

      {/* Form Validation Summary */}
      {Object.keys(validationErrors).some(key => validationErrors[key]) && (
        <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
          <div>
            <h3 className="text-sm font-medium text-red-900">
              Please fix the following errors:
            </h3>
            <ul className="mt-1 list-inside list-disc text-[13px] text-red-800">
              {Object.entries(validationErrors)
                .filter(([_, error]) => error)
                .map(([field, error]) => (
                  <li key={field}>{error}</li>
                ))}
            </ul>
          </div>
        </div>
      )}

      {/* Form Actions: a sticky footer that bleeds to the dialog's p-6 edges, so it never moves while the form scrolls */}
      <div className="sticky bottom-0 z-10 -mx-6 -mb-6 flex flex-col-reverse gap-2 border-t border-slate-200 bg-white px-6 py-4 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
        )}
        <Button
          type="submit"
          disabled={isLoading}
        >
          {isLoading && <LoadingSpinner size="small" className="mr-2" />}
          {submitLabel || (mode === 'create' ? 'Create Subscription' : 'Save Changes')}
        </Button>
      </div>

      {/* Inline Payment Method Modal */}
      <InlinePaymentMethodModal
        open={isPaymentMethodModalOpen}
        onOpenChange={setIsPaymentMethodModalOpen}
        onPaymentMethodCreated={handlePaymentMethodCreated}
      />
    </form>
  )
}

/**
 * One fixed message slot under a field. Helper text and status (error or success)
 * share a single grid cell, so the slot's height never changes when validation
 * runs on blur. This keeps buttons below the form from jumping under the cursor.
 */
function FieldMessage({
  id,
  error,
  success,
  helper,
}: {
  /** Referenced by the field's aria-describedby */
  id?: string
  error?: string
  success?: string
  helper?: string
}) {
  const hasStatus = Boolean(error || success)

  return (
    <div id={id} className="mt-1.5 grid min-h-5 text-xs leading-5">
      {helper && (
        <p
          className={cn('text-slate-500 [grid-area:1/1]', hasStatus && 'invisible')}
          aria-hidden={hasStatus || undefined}
        >
          {helper}
        </p>
      )}
      {error ? (
        <p className="flex items-start gap-1 text-red-600 [grid-area:1/1]">
          <AlertCircle className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" />
          {error}
        </p>
      ) : success ? (
        <p className="flex items-start gap-1 text-emerald-700 [grid-area:1/1]">
          <CheckCircle className="mt-[3px] h-3.5 w-3.5 flex-shrink-0" />
          {success}
        </p>
      ) : null}
    </div>
  )
}
