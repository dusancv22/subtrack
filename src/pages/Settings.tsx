import { useAuth } from '@/hooks/use-auth'
import { LoadingSpinner } from '@/components/ui'
import { User } from 'lucide-react'

export default function Settings() {
  const { isLoading, fullName, email } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  const initial = (fullName || email || '').charAt(0).toUpperCase()

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="page-description">
          Manage your account preferences and notifications
        </p>
      </div>

      {/* Settings Sections */}
      <div className="space-y-6">
        {/* Profile Settings */}
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Profile</h2>
          </div>
          <div className="flex items-center gap-4 px-5 py-5">
            <div
              className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-base font-semibold text-white"
              aria-hidden="true"
            >
              {initial || <User className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <h3 className="sr-only">Profile Settings</h3>
              {fullName && <p className="truncate text-sm font-medium text-slate-900">{fullName}</p>}
              {email && <p className="truncate text-sm text-slate-500">{email}</p>}
            </div>
          </div>
          <div className="border-t border-slate-100 px-5 py-3 text-[13px] text-slate-500">
            Your name and email come from the account you signed up with.
          </div>
        </section>

        {/* Notification Settings */}
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Notifications</h2>
          </div>
          <div className="divide-y divide-slate-100">
            <div className="flex items-center justify-between gap-6 px-5 py-4">
              <div>
                <h3 className="text-sm font-medium text-slate-900">Email Notifications</h3>
                <p className="mt-0.5 text-[13px] text-slate-500">Get notified about upcoming subscription renewals</p>
              </div>
              <button className="relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-slate-200 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <span className="sr-only">Use setting</span>
                <span className="pointer-events-none inline-block h-4 w-4 translate-x-0 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out"></span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-6 px-5 py-4">
              <div>
                <h3 className="text-sm font-medium text-slate-900">Push Notifications</h3>
                <p className="mt-0.5 text-[13px] text-slate-500">Receive browser notifications for important updates</p>
              </div>
              <button className="relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-slate-200 transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <span className="sr-only">Use setting</span>
                <span className="pointer-events-none inline-block h-4 w-4 translate-x-0 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out"></span>
              </button>
            </div>
          </div>
        </section>

        {/* Currency Settings */}
        <section className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Currency</h2>
          </div>
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="currency" className="text-sm font-medium text-slate-900">
              Default Currency
            </label>
            <select
              id="currency"
              name="currency"
              className="block h-9 w-full rounded-lg border border-input bg-white px-3 text-sm text-slate-900 shadow-xs transition-[border-color,box-shadow] hover:border-slate-400 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20 sm:w-56"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD (C$)</option>
            </select>
          </div>
        </section>
      </div>
    </div>
  )
}
