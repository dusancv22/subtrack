import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { toastSuccess, toastError, toastWarning, toastInfo, toast } from '@/hooks'

export function ToastDemo() {
  const handleSuccessToast = () => {
    toastSuccess({
      title: "Success!",
      description: "Your subscription was created successfully.",
    })
  }

  const handleErrorToast = () => {
    toastError({
      title: "Error occurred",
      description: "Failed to save your subscription. Please try again.",
    })
  }

  const handleWarningToast = () => {
    toastWarning({
      title: "Payment due soon",
      description: "Your Netflix subscription is due in 2 days.",
    })
  }

  const handleInfoToast = () => {
    toastInfo({
      title: "New feature available",
      description: "Group subscriptions are now available for all users.",
    })
  }

  const handleDefaultToast = () => {
    toast({
      title: "Default notification",
      description: "This is a default toast notification.",
    })
  }

  const handleCustomDurationToast = () => {
    toastInfo({
      title: "Custom duration",
      description: "This toast will stay for 10 seconds.",
      duration: 10000,
    })
  }

  const handleNeverDismissToast = () => {
    toastWarning({
      title: "Manual dismiss only",
      description: "This toast will only dismiss when you click the X button.",
      duration: 0,
    })
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Toast Notification Demo</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Button onClick={handleSuccessToast} variant="outline" className="w-full">
            Success Toast
          </Button>
          <Button onClick={handleErrorToast} variant="outline" className="w-full">
            Error Toast
          </Button>
          <Button onClick={handleWarningToast} variant="outline" className="w-full">
            Warning Toast
          </Button>
          <Button onClick={handleInfoToast} variant="outline" className="w-full">
            Info Toast
          </Button>
          <Button onClick={handleDefaultToast} variant="outline" className="w-full">
            Default Toast
          </Button>
          <Button onClick={handleCustomDurationToast} variant="outline" className="w-full">
            10s Duration
          </Button>
        </div>
        <Button onClick={handleNeverDismissToast} variant="outline" className="w-full">
          Manual Dismiss Only
        </Button>
      </CardContent>
    </Card>
  )
}