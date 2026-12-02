/*
 * Lightweight stand-ins for UI components and icons.
 *
 * To use one, replace the export from a hoisted vi.mock() in the test file
 * itself (vi.mock() is only hoisted within the file that contains it, so it
 * cannot be wrapped in a helper function here). Keep the rest of the module
 * real with importOriginal, e.g.:
 *
 *   vi.mock('@/components/ui', async (importOriginal) => {
 *     const { MockLoadingSpinner } = await import('@/__tests__/utils/mock-components')
 *     return { ...(await importOriginal<typeof import('@/components/ui')>()), LoadingSpinner: MockLoadingSpinner }
 *   })
 */

// Mock UI Components
export const MockLoadingSpinner = ({ size = 'medium', className = '' }: { size?: string; className?: string }) => (
  <div data-testid="loading-spinner" className={`spinner ${size} ${className}`}>
    Loading...
  </div>
)

export const MockButton = ({ children, onClick, disabled, type, variant, className, ...props }: any) => (
  <button
    type={type || 'button'}
    onClick={onClick}
    disabled={disabled}
    className={`btn ${variant || 'default'} ${className || ''}`}
    data-testid="button"
    {...props}
  >
    {children}
  </button>
)

export const MockInput = ({ value, onChange, onBlur, onFocus, className, disabled, ...props }: any) => (
  <input
    value={value}
    onChange={onChange}
    onBlur={onBlur}
    onFocus={onFocus}
    className={className}
    disabled={disabled}
    data-testid="input"
    {...props}
  />
)

export const MockSelect = ({ value, onValueChange, children, disabled }: any) => (
  <select 
    value={value} 
    onChange={(e) => onValueChange?.(e.target.value)}
    disabled={disabled}
    data-testid="select"
  >
    {children}
  </select>
)

export const MockSelectTrigger = ({ children, className }: any) => (
  <div className={className} data-testid="select-trigger">
    {children}
  </div>
)

export const MockSelectValue = ({ placeholder }: any) => (
  <span data-testid="select-value">{placeholder}</span>
)

export const MockSelectContent = ({ children }: any) => (
  <div data-testid="select-content">{children}</div>
)

export const MockSelectItem = ({ value, children }: any) => (
  <option value={value} data-testid="select-item">
    {children}
  </option>
)

export const MockLabel = ({ children, htmlFor, className }: any) => (
  <label htmlFor={htmlFor} className={className} data-testid="label">
    {children}
  </label>
)

// Mock Icons
export const MockIcon = ({ className = '', testId }: { className?: string; testId: string }) => (
  <span className={className} data-testid={testId}>
    📍
  </span>
)

export const MockAlertCircle = ({ className }: { className?: string }) => (
  <MockIcon className={className} testId="alert-circle-icon" />
)

export const MockCheckCircle = ({ className }: { className?: string }) => (
  <MockIcon className={className} testId="check-circle-icon" />
)

export const MockDollarSign = ({ className }: { className?: string }) => (
  <MockIcon className={className} testId="dollar-sign-icon" />
)