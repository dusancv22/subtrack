import {
  DollarSign,
  Bell,
  Users,
  BarChart3,
  Shield,
  Smartphone,
  Calendar,
  Download
} from 'lucide-react'

const benefits = [
  {
    icon: DollarSign,
    title: 'Stop Overpaying',
    description: 'Track every subscription and identify unused or duplicate services. Save an average of $300+ per year.',
  },
  {
    icon: Bell,
    title: 'Never Miss a Payment',
    description: 'Get smart notifications before renewals, price changes, and free trial endings. Stay always informed.',
  },
  {
    icon: Users,
    title: 'Share with Family',
    description: 'Manage joint subscriptions with family and friends. Split costs fairly and avoid duplicate payments.',
  },
  {
    icon: BarChart3,
    title: 'Detailed Analytics',
    description: 'Visualize your spending patterns, track trends, and make informed decisions about your subscriptions.',
  },
  {
    icon: Shield,
    title: 'Bank-Level Security',
    description: 'Your financial data is protected with enterprise-grade encryption and zero-knowledge architecture.',
  },
  {
    icon: Smartphone,
    title: 'Mobile & Desktop',
    description: 'Access your subscription data anywhere with our responsive web app and upcoming mobile apps.',
  },
  {
    icon: Calendar,
    title: 'Smart Reminders',
    description: 'Customizable notifications for renewals, free trial endings, and payment method updates.',
  },
  {
    icon: Download,
    title: 'Export Your Data',
    description: 'Download your subscription data anytime in CSV format. Your data belongs to you, always.',
  }
]

export default function BenefitsSection() {
  return (
    <section id="benefits" className="bg-slate-50 px-4 py-20 sm:py-24 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Everything you need to master your subscriptions
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-slate-600">
            From tracking to analytics, from personal to family plans - SubTrack provides
            all the tools you need to take control of your recurring expenses.
          </p>
        </div>

        {/* One surface, hairline-divided cells */}
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => (
            <div key={benefit.title} className="bg-white p-6">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
                <benefit.icon className="h-4 w-4" />
              </div>
              <h3 className="mt-4 text-[15px] font-semibold text-slate-900">
                {benefit.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {benefit.description}
              </p>
            </div>
          ))}
        </div>

        {/* Stats section */}
        <dl className="mt-12 grid grid-cols-1 gap-8 border-t border-slate-200 pt-10 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-slate-500">Average annual savings</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">$300+</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Uptime reliability</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">99.9%</dd>
          </div>
          <div>
            <dt className="text-sm text-slate-500">Smart monitoring</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">24/7</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
