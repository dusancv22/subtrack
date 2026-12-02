import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Lock, Shield, Star, Users } from 'lucide-react'

export function CTASection() {
  return (
    <section className="bg-white px-4 py-20 sm:py-24 md:px-8">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-center lg:gap-16">
          <div>
            {/* Urgency Badge */}
            <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1 shadow-xs">
              <Clock className="h-3.5 w-3.5 text-blue-600" />
              <span className="text-[13px] font-medium text-slate-700">
                Limited Time: 30-Day Free Trial + 50% Off First Year
              </span>
            </div>

            {/* Main Heading */}
            <h2 className="mt-6 max-w-xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Ready to simplify your subscriptions?
            </h2>

            {/* Subheading */}
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-600">
              Start tracking today and never miss a payment. Join 10,000+ users who are already saving money on their subscriptions.
            </p>

            {/* Benefits */}
            <ul className="mt-6 flex flex-col gap-3 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-slate-400" />
                No Credit Card Required
              </li>
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 text-slate-400" />
                Free for Personal Use
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                Setup in Under 2 Minutes
              </li>
            </ul>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                to="/sign-up"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-[15px] font-medium text-white shadow-xs transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Sign Up Free – No Card Needed
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/sign-in"
                className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-[15px] font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                I Already Have an Account
              </Link>
            </div>
          </div>

          {/* Social Proof */}
          <div>
            <dl className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-baseline justify-between gap-4 px-5 py-4">
                <dt className="text-sm text-slate-500">Happy Users</dt>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">10,000+</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-4">
                <dt className="text-sm text-slate-500">Average Annual Savings</dt>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums text-slate-900">$500+</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 px-5 py-4">
                <dt className="text-sm text-slate-500">User Rating</dt>
                <dd className="flex items-center gap-1 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">
                  4.9
                  <Star className="h-4 w-4 fill-current text-slate-900" aria-label="stars" />
                </dd>
              </div>
            </dl>

            {/* Trust Signals */}
            <ul className="mt-5 flex flex-col gap-2.5 text-[13px] text-slate-500">
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-slate-400" />
                <span>SOC 2 Compliant</span>
              </li>
              <li className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-slate-400" />
                <span>256-bit SSL Encryption</span>
              </li>
              <li className="flex items-center gap-2">
                <Star className="h-4 w-4 text-slate-400" />
                <span>Featured on Product Hunt</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
