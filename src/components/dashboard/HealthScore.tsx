import { useMemo } from 'react'
import { Lightbulb } from 'lucide-react'
import { cn, formatCurrency } from '@/utils'
import type { DashboardMetrics, Subscription } from '@/types'

export interface HealthScoreProps {
  metrics: DashboardMetrics
  overdueSubscriptions: Subscription[]
  upcomingSubscriptions: Subscription[]
  isLoading?: boolean
  error?: string
  className?: string
}

interface HealthFactor {
  id: string
  name: string
  score: number
  weight: number
  description: string
  status: 'excellent' | 'good' | 'warning' | 'poor'
  recommendation?: string
}

export function HealthScore({
  metrics,
  overdueSubscriptions,
  upcomingSubscriptions,
  isLoading = false,
  error,
  className,
}: HealthScoreProps) {
  const healthAnalysis = useMemo(() => {
    const factors: HealthFactor[] = []
    
    // Factor 1: Payment Timeliness (30% weight)
    const overdueCount = overdueSubscriptions.length
    const paymentScore = overdueCount === 0 ? 100 : Math.max(0, 100 - (overdueCount * 25))
    factors.push({
      id: 'payment-timeliness',
      name: 'Payment Timeliness',
      score: paymentScore,
      weight: 0.3,
      description: `${overdueCount} overdue subscriptions`,
      status: paymentScore >= 90 ? 'excellent' : paymentScore >= 70 ? 'good' : paymentScore >= 50 ? 'warning' : 'poor',
      recommendation: overdueCount > 0 ? 'Update payment methods and resolve overdue subscriptions' : undefined,
    })

    // Factor 2: Subscription Diversity (20% weight)
    const totalSubs = metrics.activeSubscriptions
    const diversityScore = Math.min(100, Math.max(0, (totalSubs * 10) - 20)) // Penalize too few or too many
    factors.push({
      id: 'subscription-diversity',
      name: 'Subscription Management',
      score: diversityScore,
      weight: 0.2,
      description: `${totalSubs} active subscriptions`,
      status: diversityScore >= 80 ? 'excellent' : diversityScore >= 60 ? 'good' : diversityScore >= 40 ? 'warning' : 'poor',
      recommendation: totalSubs < 3 ? 'Consider adding more subscriptions to diversify your services' : 
                     totalSubs > 15 ? 'You may have too many subscriptions - consider consolidating' : undefined,
    })

    // Factor 3: Cost Management (25% weight)
    const totalMonthly = metrics.personalMonthly + metrics.groupMonthly
    const avgCostPerSub = totalSubs > 0 ? totalMonthly / totalSubs : 0
    const costScore = Math.max(0, 100 - Math.max(0, (avgCostPerSub - 10) * 2)) // Penalize high average costs
    factors.push({
      id: 'cost-management',
      name: 'Cost Efficiency',
      score: costScore,
      weight: 0.25,
      description: `${formatCurrency(avgCostPerSub)} average per subscription`,
      status: costScore >= 80 ? 'excellent' : costScore >= 60 ? 'good' : costScore >= 40 ? 'warning' : 'poor',
      recommendation: avgCostPerSub > 15 ? 'Look for cheaper alternatives or bundle deals' : undefined,
    })

    // Factor 4: Group Utilization (15% weight)
    const groupPercentage = totalMonthly > 0 ? (metrics.groupMonthly / totalMonthly) * 100 : 0
    const groupScore = Math.min(100, groupPercentage * 2) // Reward group sharing
    factors.push({
      id: 'group-utilization',
      name: 'Group Sharing',
      score: groupScore,
      weight: 0.15,
      description: `${groupPercentage.toFixed(1)}% of spending through groups`,
      status: groupScore >= 70 ? 'excellent' : groupScore >= 40 ? 'good' : groupScore >= 20 ? 'warning' : 'poor',
      recommendation: groupPercentage < 30 ? 'Consider sharing more subscriptions with family or friends' : undefined,
    })

    // Factor 5: Upcoming Payment Preparedness (10% weight)
    const urgentCount = upcomingSubscriptions.filter(sub => {
      const daysUntil = Math.ceil((new Date(sub.next_billing_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
      return daysUntil <= 2
    }).length
    const preparednessScore = urgentCount === 0 ? 100 : Math.max(0, 100 - (urgentCount * 20))
    factors.push({
      id: 'payment-preparedness',
      name: 'Payment Preparedness',
      score: preparednessScore,
      weight: 0.1,
      description: `${urgentCount} subscriptions due within 2 days`,
      status: preparednessScore >= 90 ? 'excellent' : preparednessScore >= 70 ? 'good' : preparednessScore >= 50 ? 'warning' : 'poor',
      recommendation: urgentCount > 0 ? 'Review upcoming payments and ensure sufficient funds' : undefined,
    })

    // Calculate overall score
    const overallScore = Math.round(
      factors.reduce((total, factor) => total + (factor.score * factor.weight), 0)
    )

    const overallStatus: HealthFactor['status'] = 
      overallScore >= 80 ? 'excellent' : 
      overallScore >= 65 ? 'good' : 
      overallScore >= 45 ? 'warning' : 'poor'

    return {
      overallScore,
      overallStatus,
      factors,
    }
  }, [metrics, overdueSubscriptions, upcomingSubscriptions])

  const header = (
    <div className="panel-header">
      <h2 className="panel-title">Subscription health score</h2>
    </div>
  )

  if (isLoading) {
    return (
      <section className={cn('panel', className)}>
        {header}
        <div className="p-5">
          <HealthScoreSkeleton />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className={cn('panel', className)}>
        {header}
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to calculate health score</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  const recommendations = healthAnalysis.factors.filter(factor => factor.recommendation)

  return (
    <section className={cn('panel', className)}>
      {header}
      <div className="grid gap-6 p-5 md:grid-cols-[176px_minmax(0,1fr)] md:gap-8">
        {/* Overall Score Display */}
        <div className="flex flex-col items-center justify-center text-center md:border-r md:border-slate-100 md:pr-8">
          <HealthScoreGauge score={healthAnalysis.overallScore} status={healthAnalysis.overallStatus} />
          <div className="mt-3 flex items-center gap-1.5 text-[13px] font-medium text-slate-700">
            <span className={cn('h-2 w-2 rounded-full', STATUS_DOT[healthAnalysis.overallStatus])} aria-hidden="true" />
            {getScoreLabel(healthAnalysis.overallScore)} health score
          </div>
        </div>

        {/* Health Factors Breakdown */}
        <div>
          <h3 className="mb-1 text-[13px] font-medium text-slate-700">Health factors</h3>
          <ul className="divide-y divide-slate-100">
            {healthAnalysis.factors.map((factor) => (
              <HealthFactorCard key={factor.id} factor={factor} />
            ))}
          </ul>
        </div>
      </div>

      {/* Recommendations */}
      <div className="border-t border-slate-100 px-5 py-4">
        <h4 className="flex items-center gap-2 text-[13px] font-medium text-slate-900">
          <Lightbulb className="h-4 w-4 text-blue-600" />
          Recommendations
        </h4>
        <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
          {recommendations.map((factor) => (
            <li key={factor.id} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
              <span>{factor.recommendation}</span>
            </li>
          ))}
          {recommendations.length === 0 && (
            <li>
              Great job! Your subscription health is in good shape. Keep monitoring your subscriptions regularly.
            </li>
          )}
        </ul>
      </div>
    </section>
  )
}

// Status colours carry meaning only: green excellent, blue good, amber fair, red poor.
const STATUS_STROKE: Record<HealthFactor['status'], string> = {
  excellent: '#059669', // emerald-600
  good: '#2563eb', // blue-600
  warning: '#f59e0b', // amber-500
  poor: '#dc2626', // red-600
}

const STATUS_DOT: Record<HealthFactor['status'], string> = {
  excellent: 'bg-emerald-600',
  good: 'bg-blue-600',
  warning: 'bg-amber-500',
  poor: 'bg-red-600',
}

interface HealthScoreGaugeProps {
  score: number
  status: HealthFactor['status']
}

function HealthScoreGauge({ score, status }: HealthScoreGaugeProps) {
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (score / 100) * circumference

  return (
    <div className="relative h-32 w-32">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
        {/* Track */}
        <circle cx="50" cy="50" r={radius} stroke="#f1f5f9" strokeWidth="7" fill="none" />
        {/* Progress */}
        <circle
          cx="50"
          cy="50"
          r={radius}
          stroke={STATUS_STROKE[status]}
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900">{score}</span>
        <span className="text-xs text-slate-500">of 100</span>
      </div>
    </div>
  )
}

interface HealthFactorCardProps {
  factor: HealthFactor
}

function HealthFactorCard({ factor }: HealthFactorCardProps) {
  const score = Math.round(factor.score)

  return (
    <li className="py-2.5">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-slate-900">{factor.name}</div>
          <div className="truncate text-xs text-slate-500">{factor.description}</div>
        </div>
        <div className="flex-shrink-0 text-right">
          <div className="text-sm font-semibold tabular-nums text-slate-900">{score}</div>
          <div className="text-2xs tabular-nums text-slate-500">
            {(factor.weight * 100).toFixed(0)}% weight
          </div>
        </div>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn('h-full rounded-full', STATUS_DOT[factor.status])}
          style={{ width: `${Math.max(0, Math.min(100, factor.score))}%` }}
        />
      </div>
    </li>
  )
}

function HealthScoreSkeleton() {
  return (
    <div className="grid animate-pulse gap-6 md:grid-cols-[176px_minmax(0,1fr)]">
      <div className="flex flex-col items-center">
        <div className="mb-3 h-32 w-32 rounded-full bg-slate-100"></div>
        <div className="h-3.5 w-28 rounded bg-slate-200/70"></div>
      </div>
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i}>
            <div className="mb-1.5 h-3.5 w-40 rounded bg-slate-200/70"></div>
            <div className="h-1 w-full rounded bg-slate-100"></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent'
  if (score >= 65) return 'Good'
  if (score >= 45) return 'Fair'
  return 'Poor'
}
