import { Clock, Plus, Eye, TrendingUp } from 'lucide-react'

// A real three-step sequence, so the steps are numbered.
const steps = [
  {
    step: '1',
    icon: Plus,
    title: 'Add Your Subscriptions',
    description: 'Quickly add all your recurring subscriptions - from streaming services to software tools. Manual entry or connect your bank account for automatic detection.',
  },
  {
    step: '2',
    icon: Eye,
    title: 'Monitor & Track',
    description: 'Get a complete overview of your monthly and yearly spending. Receive smart notifications before renewals and price changes.',
  },
  {
    step: '3',
    icon: TrendingUp,
    title: 'Optimize & Save',
    description: 'Identify unused subscriptions, find better deals, and share family plans. Watch your subscription costs decrease month by month.',
  }
]

export default function HowItWorksSection() {
  return (
    <section id="how-it-works" className="border-y border-slate-200 bg-white px-4 py-20 sm:py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            How SubTrack works
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            Get started in minutes and begin saving money immediately.
            Our simple 3-step process makes subscription management effortless.
          </p>
        </div>

        <ol className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-3 lg:gap-8">
          {steps.map((step, index) => (
            <li key={step.step} className="relative">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold tabular-nums text-white">
                  {step.step}
                </span>
                {/* Connector line between steps (desktop only) */}
                {index < steps.length - 1 && (
                  <span className="hidden h-px flex-1 bg-slate-200 lg:block" aria-hidden="true" />
                )}
              </div>
              <div className="mt-5 flex items-center gap-2">
                <step.icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
              </div>
              <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-slate-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        {/* Bottom CTA */}
        <div className="mt-14 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700">
          <Clock className="h-4 w-4 text-slate-400" />
          Ready to start saving? It takes less than 2 minutes to set up
        </div>
      </div>
    </section>
  )
}
