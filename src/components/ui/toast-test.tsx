// Test file to verify toast system functionality - can be removed after testing

import { Button } from './button'
import { toastSuccess, toastError, toastWarning, toastInfo } from '@/hooks/use-toast'

export function ToastTest() {
  const testSuccess = () => {
    toastSuccess({
      title: "Success test",
      description: "This is a success toast notification.",
    })
  }

  const testError = () => {
    toastError({
      title: "Error test",
      description: "This is an error toast notification.",
    })
  }

  const testWarning = () => {
    toastWarning({
      title: "Warning test", 
      description: "This is a warning toast notification.",
    })
  }

  const testInfo = () => {
    toastInfo({
      title: "Info test",
      description: "This is an info toast notification.",
    })
  }

  return (
    <div className="space-y-2 p-4">
      <h3 className="text-lg font-medium">Toast System Test</h3>
      <div className="flex gap-2">
        <Button onClick={testSuccess} size="sm">Success</Button>
        <Button onClick={testError} size="sm">Error</Button>
        <Button onClick={testWarning} size="sm">Warning</Button>
        <Button onClick={testInfo} size="sm">Info</Button>
      </div>
    </div>
  )
}