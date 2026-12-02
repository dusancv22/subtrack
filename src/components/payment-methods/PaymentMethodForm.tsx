import { useState, useEffect, useId } from 'react'
import { useForm, Controller } from 'react-hook-form'
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorMessage,
} from '@/components/ui'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type {
  PaymentMethodFormData,
  PaymentMethod
} from '@/types/payment-method'
import {
  PaymentType,
  CardType,
  PAYMENT_TYPE_OPTIONS,
  CARD_TYPE_OPTIONS,
  MONTH_OPTIONS,
  YEAR_OPTIONS,
  isCardType,
  isPayPalType,
  isBankAccountType
} from '@/types/payment-method'
import { validatePaymentMethodData } from '@/services/payment-methods'

export interface PaymentMethodFormProps {
  initialData?: Partial<PaymentMethod>
  onSubmit: (data: PaymentMethodFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
  error?: string | null
  mode?: 'create' | 'edit'
  submitLabel?: string
  showSetAsDefault?: boolean
  className?: string
}

interface FormData extends PaymentMethodFormData {
  // Include all optional fields for form handling
  type: PaymentType
  name: string
  card_name?: string
  last_four?: string
  card_type?: string
  expiration_month?: number
  expiration_year?: number
  paypal_email?: string
  bank_name?: string
  is_default?: boolean
}

export function PaymentMethodForm({
  initialData,
  onSubmit,
  onCancel,
  isLoading = false,
  error,
  mode = 'create',
  submitLabel,
  showSetAsDefault = true,
  className
}: PaymentMethodFormProps) {
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    clearErrors,
    formState: { errors, isDirty }
  } = useForm<FormData>({
    defaultValues: {
      type: initialData?.type || PaymentType.CREDIT_CARD,
      name: initialData?.name || '',
      card_name: initialData?.card_name || '',
      last_four: initialData?.last_four || '',
      card_type: initialData?.card_type || CardType.VISA,
      expiration_month: initialData?.expiration_month || undefined,
      expiration_year: initialData?.expiration_year || undefined,
      paypal_email: initialData?.paypal_email || '',
      bank_name: initialData?.bank_name || '',
      is_default: initialData?.is_default || false
    }
  })

  const selectedType = watch('type')
  const isCard = isCardType(selectedType)
  const isPayPal = isPayPalType(selectedType)
  const isBankAccount = isBankAccountType(selectedType)

  // Unique ids link each label and error message to its control
  const idPrefix = useId()
  const fieldId = (field: keyof FormData) => `${idPrefix}-${field}`
  const errorId = (field: keyof FormData) => `${fieldId(field)}-error`
  const fieldA11yProps = (field: keyof FormData) => ({
    id: fieldId(field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? errorId(field) : undefined,
  })

  // Reset form when initialData changes
  useEffect(() => {
    if (initialData) {
      reset({
        type: initialData.type || PaymentType.CREDIT_CARD,
        name: initialData.name || '',
        card_name: initialData.card_name || '',
        last_four: initialData.last_four || '',
        card_type: initialData.card_type || CardType.VISA,
        expiration_month: initialData.expiration_month || undefined,
        expiration_year: initialData.expiration_year || undefined,
        paypal_email: initialData.paypal_email || '',
        bank_name: initialData.bank_name || '',
        is_default: initialData.is_default || false
      })
    }
  }, [initialData, reset])

  // Clear type-specific fields when payment type changes
  useEffect(() => {
    clearErrors()
    setValidationErrors([])
    
    if (!isCard) {
      setValue('card_name', '')
      setValue('last_four', '')
      setValue('card_type', undefined)
      setValue('expiration_month', undefined)
      setValue('expiration_year', undefined)
    }
    if (!isPayPal) {
      setValue('paypal_email', '')
    }
    if (!isBankAccount) {
      setValue('bank_name', '')
    }
  }, [selectedType, isCard, isPayPal, isBankAccount, setValue, clearErrors])

  const onFormSubmit = async (data: FormData) => {
    try {
      setValidationErrors([])
      
      // Client-side validation
      const errors = validatePaymentMethodData(data)
      if (errors.length > 0) {
        setValidationErrors(errors)
        return
      }

      // Clean up data based on payment type
      const cleanData: PaymentMethodFormData = {
        type: data.type,
        name: data.name.trim(),
        is_default: data.is_default || false
      }

      if (isCard) {
        cleanData.card_name = data.card_name?.trim()
        cleanData.last_four = data.last_four?.trim()
        cleanData.card_type = data.card_type
        cleanData.expiration_month = data.expiration_month
        cleanData.expiration_year = data.expiration_year
      } else if (isPayPal) {
        cleanData.paypal_email = data.paypal_email?.trim()
      } else if (isBankAccount) {
        cleanData.bank_name = data.bank_name?.trim()
      }

      await onSubmit(cleanData)
      
    } catch (err: any) {
      console.error('Failed to submit payment method:', err)
      // Error handling is done by parent component
    }
  }

  const handleCancel = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Are you sure you want to cancel?'
      )
      if (!confirmed) return
    }
    onCancel()
  }

  return (
    <form onSubmit={handleSubmit(onFormSubmit)} className={cn('space-y-5', className)}>
      {/* Error Messages */}
      {(error || validationErrors.length > 0) && (
        <div className="space-y-1.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          {error && <ErrorMessage message={error} variant="compact" className="text-red-700" />}
          {validationErrors.map((err, index) => (
            <ErrorMessage key={index} message={err} variant="compact" className="text-red-700" />
          ))}
        </div>
      )}

      {/* Payment Type Selection */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('type')}>
          Payment Type <span className="text-red-600">*</span>
        </Label>
        <Controller
          name="type"
          control={control}
          rules={{ required: 'Payment type is required' }}
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={field.onChange}
              disabled={isLoading}
            >
              <SelectTrigger {...fieldA11yProps('type')}>
                <SelectValue placeholder="Select payment type" />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
        {errors.type && (
          <p id={errorId('type')} className="text-xs leading-5 text-red-600">{errors.type.message}</p>
        )}
      </div>

      {/* Payment Method Name */}
      <div className="space-y-2">
        <Label htmlFor={fieldId('name')}>
          Payment Method Name <span className="text-red-600">*</span>
        </Label>
        <Input
          {...register('name', { required: 'Payment method name is required' })}
          {...fieldA11yProps('name')}
          placeholder="e.g., Personal Visa, Work PayPal"
          disabled={isLoading}
        />
        {errors.name && (
          <p id={errorId('name')} className="text-xs leading-5 text-red-600">{errors.name.message}</p>
        )}
      </div>

      {/* Card-specific fields */}
      {isCard && (
        <Card className="bg-slate-50/60 shadow-none">
          <CardHeader className="p-4 pb-0">
            <CardTitle className="text-sm">Card Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 p-4">
            <div className="space-y-2">
              <Label htmlFor={fieldId('card_name')}>
                Name on Card <span className="text-red-600">*</span>
              </Label>
              <Input
                {...register('card_name', { required: 'Name on card is required' })}
                {...fieldA11yProps('card_name')}
                placeholder="John Doe"
                disabled={isLoading}
              />
              {errors.card_name && (
                <p id={errorId('card_name')} className="text-xs leading-5 text-red-600">{errors.card_name.message}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={fieldId('card_type')}>
                  Card Type <span className="text-red-600">*</span>
                </Label>
                <Controller
                  name="card_type"
                  control={control}
                  rules={{ required: 'Card type is required' }}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isLoading}
                    >
                      <SelectTrigger {...fieldA11yProps('card_type')}>
                        <SelectValue placeholder="Select card type" />
                      </SelectTrigger>
                      <SelectContent>
                        {CARD_TYPE_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.card_type && (
                  <p id={errorId('card_type')} className="text-xs leading-5 text-red-600">{errors.card_type.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId('last_four')}>
                  Last 4 Digits <span className="text-red-600">*</span>
                </Label>
                <Input
                  {...register('last_four', {
                    required: 'Last 4 digits are required',
                    pattern: {
                      value: /^\d{4}$/,
                      message: 'Must be exactly 4 digits'
                    }
                  })}
                  {...fieldA11yProps('last_four')}
                  placeholder="1234"
                  maxLength={4}
                  disabled={isLoading}
                />
                {errors.last_four && (
                  <p id={errorId('last_four')} className="text-xs leading-5 text-red-600">{errors.last_four.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={fieldId('expiration_month')}>
                  Expiration Month <span className="text-red-600">*</span>
                </Label>
                <Controller
                  name="expiration_month"
                  control={control}
                  rules={{ required: 'Expiration month is required' }}
                  render={({ field }) => (
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      disabled={isLoading}
                    >
                      <SelectTrigger {...fieldA11yProps('expiration_month')}>
                        <SelectValue placeholder="Month" />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.expiration_month && (
                  <p id={errorId('expiration_month')} className="text-xs leading-5 text-red-600">{errors.expiration_month.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor={fieldId('expiration_year')}>
                  Expiration Year <span className="text-red-600">*</span>
                </Label>
                <Controller
                  name="expiration_year"
                  control={control}
                  rules={{ required: 'Expiration year is required' }}
                  render={({ field }) => (
                    <Select
                      value={field.value?.toString()}
                      onValueChange={(value) => field.onChange(parseInt(value))}
                      disabled={isLoading}
                    >
                      <SelectTrigger {...fieldA11yProps('expiration_year')}>
                        <SelectValue placeholder="Year" />
                      </SelectTrigger>
                      <SelectContent>
                        {YEAR_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                {errors.expiration_year && (
                  <p id={errorId('expiration_year')} className="text-xs leading-5 text-red-600">{errors.expiration_year.message}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PayPal-specific fields */}
      {isPayPal && (
        <Card className="bg-slate-50/60 shadow-none">
          <CardHeader className="p-4 pb-0">
            <CardTitle className="text-sm">PayPal Details</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              <Label htmlFor={fieldId('paypal_email')}>
                PayPal Email <span className="text-red-600">*</span>
              </Label>
              <Input
                {...register('paypal_email', {
                  required: 'PayPal email is required',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'Please enter a valid email address'
                  }
                })}
                {...fieldA11yProps('paypal_email')}
                type="email"
                placeholder="john.doe@example.com"
                disabled={isLoading}
              />
              {errors.paypal_email && (
                <p id={errorId('paypal_email')} className="text-xs leading-5 text-red-600">{errors.paypal_email.message}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bank Account-specific fields */}
      {isBankAccount && (
        <Card className="bg-slate-50/60 shadow-none">
          <CardHeader className="p-4 pb-0">
            <CardTitle className="text-sm">Bank Account Details</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <div className="space-y-2">
              <Label htmlFor={fieldId('bank_name')}>
                Bank Name <span className="text-red-600">*</span>
              </Label>
              <Input
                {...register('bank_name', { required: 'Bank name is required' })}
                {...fieldA11yProps('bank_name')}
                placeholder="Chase, Bank of America, etc."
                disabled={isLoading}
              />
              {errors.bank_name && (
                <p id={errorId('bank_name')} className="text-xs leading-5 text-red-600">{errors.bank_name.message}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Set as Default */}
      {showSetAsDefault && (
        <div className="flex items-center space-x-2">
          <Controller
            name="is_default"
            control={control}
            render={({ field }) => (
              <Checkbox
                id="is_default"
                checked={field.value}
                onCheckedChange={field.onChange}
                disabled={isLoading}
              />
            )}
          />
          <Label htmlFor="is_default" className="text-sm font-normal text-slate-700">
            Set as default payment method
          </Label>
        </div>
      )}

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={handleCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
        >
          {isLoading ? 'Saving...' : submitLabel || `${mode === 'edit' ? 'Update' : 'Add'} Payment Method`}
        </Button>
      </div>
    </form>
  )
}