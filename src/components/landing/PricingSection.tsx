import { useState } from 'react'
import { Check, Crown, Users, BarChart3, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/utils'

export function PricingSection() {
  const [isAnnual, setIsAnnual] = useState(false)

  const plans = [
    {
      name: 'Starter',
      description: 'Perfect for individuals just getting started',
      price: { monthly: 0, annual: 0 },
      icon: Users,
      features: [
        'Track up to 10 subscriptions',
        'Basic reminders',
        'Personal dashboard',
        'Email notifications',
        'Mobile app access',
        'Basic analytics'
      ],
      limitations: [
        'No group sharing',
        'Limited export options'
      ],
      cta: 'Start Free',
      popular: false,
    },
    {
      name: 'Pro',
      description: 'Great for couples and small families',
      price: { monthly: 9, annual: 7 },
      icon: Crown,
      features: [
        'Unlimited subscriptions',
        'Group sharing (up to 5 members)',
        'Advanced reminders',
        'Cost splitting',
        'Priority email support',
        'Advanced analytics',
        'Export to CSV/PDF',
        'Multi-currency support',
        'Custom categories'
      ],
      cta: 'Choose Pro',
      popular: true,
    },
    {
      name: 'Team',
      description: 'Perfect for large families and teams',
      price: { monthly: 29, annual: 23 },
      icon: BarChart3,
      features: [
        'Everything in Pro',
        'Unlimited group members',
        'Team admin controls',
        'Advanced reporting',
        'API access',
        'Priority chat support',
        'Custom integrations',
        'Dedicated account manager',
        'Advanced permissions'
      ],
      cta: 'Choose Team',
      popular: false,
    }
  ]

  return (
    <section id="pricing" className="bg-slate-50 px-4 py-20 sm:py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Simple pricing
            </h2>
            <p className="mt-4 text-lg text-slate-600">
              Choose the perfect plan for your needs. All plans include our core features with no hidden fees.
            </p>
          </div>

          {/* Annual/Monthly Toggle */}
          <div className="segmented self-start p-1 md:self-auto" role="group" aria-label="Billing period">
            <button
              onClick={() => setIsAnnual(false)}
              data-active={!isAnnual}
              aria-pressed={!isAnnual}
              className="segmented-item h-8 px-4 text-sm"
            >
              Monthly
            </button>
            <button
              onClick={() => setIsAnnual(true)}
              data-active={isAnnual}
              aria-pressed={isAnnual}
              className="segmented-item h-8 gap-2 px-4 text-sm"
            >
              Annual
              <span className="rounded-md bg-blue-50 px-1.5 text-xs font-medium leading-[18px] text-blue-700">
                Save 20%
              </span>
            </button>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const IconComponent = plan.icon
            const price = isAnnual ? plan.price.annual : plan.price.monthly

            return (
              <div
                key={plan.name}
                className={cn(
                  'relative flex flex-col rounded-xl border bg-white p-7',
                  plan.popular
                    ? 'border-blue-600 shadow-lg ring-1 ring-blue-600'
                    : 'border-slate-200 shadow-xs'
                )}
              >
                {/* Plan Header */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <IconComponent className={cn('h-4 w-4', plan.popular ? 'text-blue-600' : 'text-slate-400')} />
                    <h3 className="text-base font-semibold text-slate-900">{plan.name}</h3>
                  </div>
                  {/* Popular Badge */}
                  {plan.popular && (
                    <span className="rounded-md bg-blue-600 px-2 text-xs font-medium leading-5 text-white">
                      Most Popular
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm text-slate-500">{plan.description}</p>

                {/* Price */}
                <div className="mt-6">
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-semibold tracking-tight tabular-nums text-slate-900">${price}</span>
                    <span className="text-sm text-slate-500">/{isAnnual ? 'year' : 'month'}</span>
                  </div>
                  <p className="mt-1 h-5 text-[13px] text-slate-500">
                    {isAnnual && plan.price.annual > 0 && (
                      <>Save ${(plan.price.monthly * 12 - plan.price.annual * 12)} annually</>
                    )}
                    {plan.price.monthly === 0 && 'No credit card required'}
                  </p>
                </div>

                {/* CTA Button */}
                <Link
                  to="/sign-up"
                  className={cn(
                    'mt-6 inline-flex h-10 w-full items-center justify-center rounded-lg text-sm font-medium shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                    plan.popular
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  )}
                >
                  {plan.cta}
                </Link>

                {/* Features */}
                <ul className="mt-7 space-y-3 border-t border-slate-100 pt-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-900" />
                      <span className="text-sm text-slate-600">{feature}</span>
                    </li>
                  ))}
                  {plan.limitations && plan.limitations.map((limitation) => (
                    <li key={limitation} className="flex items-start gap-2.5">
                      <X className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-300" />
                      <span className="text-sm text-slate-400 line-through">{limitation}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        {/* Additional Info */}
        <div className="mt-10 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-6 py-5 shadow-xs md:flex-row md:items-center md:justify-between">
          <h3 className="text-sm font-semibold text-slate-900">
            All Plans Include
          </h3>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm text-slate-600 md:flex md:gap-8">
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-slate-900" />
              30-day free trial
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-slate-900" />
              Cancel anytime
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-slate-900" />
              Bank-level security
            </li>
            <li className="flex items-center gap-2">
              <Check className="h-4 w-4 text-slate-900" />
              24/7 support
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
