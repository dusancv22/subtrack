import { Link } from 'react-router-dom'
import { ArrowRight, Users, TrendingUp, Shield, Star, TrendingDown } from 'lucide-react'

// Illustrative preview rows. Renewal dates are relative to today so the
// preview always reads "due this week", matching the chip above it.
const previewRows = [
  { name: 'Netflix', context: 'Shared with Alex', amount: '$15.99', inDays: 2, initial: 'N' },
  { name: 'Spotify', context: 'Personal', amount: '$9.99', inDays: 4, initial: 'S' },
  { name: 'Figma Pro', context: 'Team subscription', amount: '$12.00', inDays: 6, initial: 'F' },
]

function addDays(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date
}

function ProductPreview() {
  return (
    <div className="relative">
      {/* Product Screenshot/Demo Placeholder */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <span className="text-sm font-semibold text-slate-900">Upcoming renewals</span>
          <span className="rounded-md border border-amber-200 bg-amber-50 px-1.5 text-xs font-medium leading-[18px] text-amber-800">
            3 subscriptions due this week
          </span>
        </div>
        <ul className="divide-y divide-slate-100">
          {previewRows.map((row) => {
            const date = addDays(row.inDays)
            return (
              <li key={row.name} className="flex items-center gap-3.5 px-5 py-3">
                <div className="flex h-11 w-11 flex-shrink-0 flex-col items-center justify-center rounded-lg border border-amber-200 bg-amber-50 leading-none">
                  <span className="text-2xs font-medium text-amber-700">
                    {date.toLocaleDateString('en-US', { month: 'short' })}
                  </span>
                  <span className="mt-0.5 text-[15px] font-semibold tabular-nums text-slate-900">
                    {date.getDate()}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-900">{row.name}</div>
                  <div className="truncate text-[13px] text-slate-500">{row.context}</div>
                </div>
                <div className="text-sm font-medium tabular-nums text-slate-900">{row.amount}</div>
              </li>
            )
          })}
        </ul>
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-5 py-3.5">
          <span className="text-[13px] text-slate-500">Monthly Total</span>
          <span className="text-base font-semibold tabular-nums text-slate-900">$37.98</span>
        </div>
      </div>

      {/* Floating Card */}
      <div className="absolute -bottom-10 left-6 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white py-2 pl-2.5 pr-3.5 shadow-lg sm:-left-6">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
          <TrendingDown className="h-4 w-4" />
        </span>
        <span className="text-[13px] font-medium text-slate-900">Saved $200 this month</span>
      </div>
    </div>
  )
}

export function HeroSection() {
  return (
    <section className="border-b border-slate-200 bg-white px-4 pb-20 pt-16 md:px-8 md:pt-24">
      <div className="mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-16">
        <div>
          {/* Main Heading */}
          <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-slate-900 sm:text-5xl lg:text-[56px]">
            Take control of your subscriptions today
          </h1>

          {/* Subheading */}
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Track personal and shared costs, get bill reminders, and save money effortlessly.
            The simple platform that helps individuals, couples, and teams manage recurring payments.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to="/sign-up"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-[15px] font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Start Free Trial
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#demo"
              className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-[15px] font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Watch Demo
            </a>
          </div>

          {/* Social Proof */}
          <ul className="mt-10 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
            <li className="flex items-center gap-2">
              <Users className="h-4 w-4 text-slate-400" />
              <span>Join 10,000+ users saving on subscriptions</span>
            </li>
            <li className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-slate-400" />
              <span>Save $500+ per year on average</span>
            </li>
            <li className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-400" />
              <span>Bank-level security</span>
            </li>
          </ul>

          {/* Trust Badges */}
          <div className="mt-8 flex flex-col gap-3 border-t border-slate-100 pt-6 text-[13px] text-slate-500 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-slate-400" />
              <span>Secured with Supabase</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-0.5 text-slate-700" aria-label="5 stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ))}
              </span>
              <span>4.9/5 from 1,200+ reviews</span>
            </div>
          </div>
        </div>

        <ProductPreview />
      </div>
    </section>
  )
}
