import { Bell, Users, BarChart3, Shield } from 'lucide-react'
import Logo from '@/components/ui/Logo'

const features = [
  {
    icon: Bell,
    title: 'Never miss a payment',
    description: 'Get notified before subscriptions renew'
  },
  {
    icon: Users,
    title: 'Group collaboration',
    description: 'Share subscriptions with teams and family'
  },
  {
    icon: BarChart3,
    title: 'Smart analytics',
    description: 'Insights into your spending patterns'
  },
  {
    icon: Shield,
    title: 'Secure & private',
    description: 'Your data is protected and encrypted'
  }
]

export default function AuthBranding() {
  return (
    <div className="relative h-full overflow-hidden border-b border-slate-200 bg-slate-50 md:border-b-0 md:border-r">
      <div className="relative flex h-full flex-col justify-between gap-6 p-6 sm:p-8 lg:p-12">
        {/* Header Section */}
        <div className="space-y-5">
          <Logo variant="dark" size="md" />
          <p className="max-w-xs text-xl font-semibold leading-snug tracking-tight text-slate-900 md:text-2xl">
            Track subscriptions with confidence
          </p>
        </div>

        {/* Features Section - Hidden on mobile for space */}
        <div className="hidden flex-1 flex-col justify-center py-4 md:flex">
          <ul className="space-y-5">
            {features.map((feature) => {
              const IconComponent = feature.icon
              return (
                <li key={feature.title} className="flex items-start gap-3.5">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-xs">
                    <IconComponent className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-slate-900">
                      {feature.title}
                    </h3>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">
                      {feature.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        {/* Compact Features for Mobile */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-2 md:hidden">
          {features.slice(0, 4).map((feature) => {
            const IconComponent = feature.icon
            return (
              <div key={feature.title} className="flex items-center gap-2">
                <IconComponent className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate text-xs font-medium text-slate-600">
                  {feature.title}
                </span>
              </div>
            )
          })}
        </div>

        {/* Social Proof Section */}
        <div className="space-y-2 border-t border-slate-200 pt-5">
          <div className="flex -space-x-1.5" aria-hidden="true">
            {/* Avatar placeholders */}
            <div className="h-7 w-7 rounded-full bg-slate-200 ring-2 ring-slate-50" />
            <div className="h-7 w-7 rounded-full bg-slate-300 ring-2 ring-slate-50" />
            <div className="h-7 w-7 rounded-full bg-slate-200 ring-2 ring-slate-50" />
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white ring-2 ring-slate-50">
              <span className="text-xs font-medium text-slate-500">+</span>
            </div>
          </div>
          <p className="text-sm font-medium text-slate-700">
            Join 10,000+ users tracking their subscriptions
          </p>
          <p className="text-xs text-slate-500">
            Demo content: user figures on this screen are placeholders.
          </p>
        </div>
      </div>
    </div>
  )
}
