import { useMemo, useState } from 'react'
import { cn, formatCurrency } from '@/utils'
import { CheckCircle, AlertTriangle, Info, Lightbulb, ArrowUpRight, ArrowDownRight, ArrowRight } from 'lucide-react'
import type { DashboardMetrics } from '@/types'

export interface CostComparisonProps {
  currentMetrics: DashboardMetrics
  historicalData?: {
    previousMonth: Record<ComparisonType, number>
    sixMonthsAgo: Record<ComparisonType, number>
    yearAgo: Record<ComparisonType, number>
  }
  isLoading?: boolean
  error?: string
  className?: string
}

type ComparisonPeriod = 'month' | 'quarter' | 'year'
type ComparisonType = 'personal' | 'group' | 'total'

export function CostComparison({
  currentMetrics,
  historicalData,
  isLoading = false,
  error,
  className,
}: CostComparisonProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<ComparisonPeriod>('month')
  const [selectedType, setSelectedType] = useState<ComparisonType>('total')

  const comparisonData = useMemo(() => {
    const current = {
      personal: currentMetrics.personalMonthly,
      group: currentMetrics.groupMonthly,
      total: currentMetrics.personalMonthly + currentMetrics.groupMonthly,
    }

    // Mock historical data if not provided
    const mockHistorical = {
      previousMonth: {
        personal: current.personal * 0.95, // 5% less last month
        group: current.group * 1.1, // 10% more last month
        total: (current.personal * 0.95) + (current.group * 1.1),
      },
      sixMonthsAgo: {
        personal: current.personal * 0.8, // 20% less 6 months ago
        group: current.group * 0.7, // 30% less 6 months ago
        total: (current.personal * 0.8) + (current.group * 0.7),
      },
      yearAgo: {
        personal: current.personal * 0.6, // 40% less a year ago
        group: current.group * 0.5, // 50% less a year ago
        total: (current.personal * 0.6) + (current.group * 0.5),
      },
    }

    const historical = historicalData || mockHistorical

    const calculations = {
      month: {
        current: current[selectedType],
        previous: historical.previousMonth[selectedType],
        change: current[selectedType] - historical.previousMonth[selectedType],
        changePercent: historical.previousMonth[selectedType] > 0 
          ? ((current[selectedType] - historical.previousMonth[selectedType]) / historical.previousMonth[selectedType]) * 100
          : 0,
      },
      quarter: {
        current: current[selectedType],
        previous: historical.sixMonthsAgo[selectedType],
        change: current[selectedType] - historical.sixMonthsAgo[selectedType],
        changePercent: historical.sixMonthsAgo[selectedType] > 0
          ? ((current[selectedType] - historical.sixMonthsAgo[selectedType]) / historical.sixMonthsAgo[selectedType]) * 100
          : 0,
      },
      year: {
        current: current[selectedType],
        previous: historical.yearAgo[selectedType],
        change: current[selectedType] - historical.yearAgo[selectedType],
        changePercent: historical.yearAgo[selectedType] > 0
          ? ((current[selectedType] - historical.yearAgo[selectedType]) / historical.yearAgo[selectedType]) * 100
          : 0,
      },
    }

    return {
      current,
      historical,
      calculations,
    }
  }, [currentMetrics, historicalData, selectedType])

  if (isLoading) {
    return (
      <section className={cn('panel', className)}>
        <div className="panel-header">
          <h2 className="panel-title">Cost comparison</h2>
        </div>
        <div className="p-5">
          <CostComparisonSkeleton />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className={cn('panel', className)}>
        <div className="panel-header">
          <h2 className="panel-title">Cost comparison</h2>
        </div>
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to load comparison data</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  const currentData = comparisonData.calculations[selectedPeriod]

  return (
    <section className={cn('panel', className)}>
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="panel-title">Cost comparison</h2>
        <div className="flex flex-wrap items-center gap-2">
          <ComparisonTypeSelector
            value={selectedType}
            onChange={setSelectedType}
          />
          <ComparisonPeriodSelector
            value={selectedPeriod}
            onChange={setSelectedPeriod}
          />
        </div>
      </div>

      <div className="space-y-6 p-5">
        {/* Main Comparison */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[13px] text-slate-500">
              Current {selectedType} spending
            </div>
            <div className="mt-0.5 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
              {formatCurrency(currentData.current)}
            </div>
          </div>

          <div className={cn(
            'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[13px] font-medium tabular-nums',
            currentData.change > 0
              ? 'border-red-200 bg-red-50 text-red-700'
              : currentData.change < 0
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-slate-200 bg-slate-50 text-slate-700'
          )}>
            {currentData.change > 0 ? (
              <ArrowUpRight className="h-3.5 w-3.5" aria-label="Increase" />
            ) : currentData.change < 0 ? (
              <ArrowDownRight className="h-3.5 w-3.5" aria-label="Decrease" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" aria-label="No change" />
            )}
            <span>
              {Math.abs(currentData.changePercent).toFixed(1)}% vs {getPeriodLabel(selectedPeriod)}
            </span>
          </div>
        </div>

        {/* Detailed Breakdown */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Current vs Previous */}
          <div className="space-y-3">
            <h3 className="text-[13px] font-medium text-slate-700">
              {getPeriodComparisonTitle(selectedPeriod)} Comparison
            </h3>

            <div className="space-y-3">
              <ComparisonBar
                label="Current"
                amount={currentData.current}
                percentage={100}
                color="blue"
                isCurrent={true}
              />
              <ComparisonBar
                label={getPeriodLabel(selectedPeriod)}
                amount={currentData.previous}
                percentage={currentData.current > 0 ? (currentData.previous / currentData.current) * 100 : 0}
                color="gray"
                isCurrent={false}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
              <span className="text-[13px] text-slate-600">Difference</span>
              <div className="text-right">
                <div className={cn(
                  'text-sm font-medium tabular-nums',
                  currentData.change > 0 ? 'text-red-700' : 'text-emerald-700'
                )}>
                  {currentData.change > 0 ? '+' : ''}{formatCurrency(currentData.change)}
                </div>
                <div className="text-xs text-slate-500">
                  {currentData.change > 0 ? 'increase' : 'decrease'}
                </div>
              </div>
            </div>
          </div>

          {/* Savings Opportunities */}
          <div className="space-y-3">
            <h3 className="text-[13px] font-medium text-slate-700">Insights & Opportunities</h3>

            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              <SavingsInsight
                title="Group vs Personal"
                description={getGroupVsPersonalInsight(comparisonData.current)}
                type={getGroupVsPersonalInsightType(comparisonData.current)}
              />

              <SavingsInsight
                title="Spending Trend"
                description={getSpendingTrendInsight(currentData)}
                type={getSpendingTrendInsightType(currentData)}
              />

              <SavingsInsight
                title="Cost Efficiency"
                description={getCostEfficiencyInsight(currentMetrics)}
                type="info"
              />
            </div>
          </div>
        </div>

        {/* Monthly Breakdown (if total is selected) */}
        {selectedType === 'total' && (
          <div className="space-y-3">
            <h3 className="text-[13px] font-medium text-slate-700">Monthly spending breakdown</h3>

            <div className="grid grid-cols-1 divide-y divide-slate-100 rounded-lg border border-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" aria-hidden="true" />
                    Personal Subscriptions
                  </span>
                  <span className="text-base font-semibold tabular-nums text-slate-900">
                    {formatCurrency(comparisonData.current.personal)}
                  </span>
                </div>
                <div className="mt-1 text-xs tabular-nums text-slate-500">
                  {comparisonData.current.total > 0
                    ? ((comparisonData.current.personal / comparisonData.current.total) * 100).toFixed(1)
                    : 0}% of total spending
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] text-slate-600">
                    <span className="h-2.5 w-2.5 rounded-sm bg-blue-400" aria-hidden="true" />
                    Group Subscriptions
                  </span>
                  <span className="text-base font-semibold tabular-nums text-slate-900">
                    {formatCurrency(comparisonData.current.group)}
                  </span>
                </div>
                <div className="mt-1 text-xs tabular-nums text-slate-500">
                  {comparisonData.current.total > 0
                    ? ((comparisonData.current.group / comparisonData.current.total) * 100).toFixed(1)
                    : 0}% of total spending
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recommendations */}
      <div className="border-t border-slate-100 px-5 py-4">
        <h4 className="flex items-center gap-2 text-[13px] font-medium text-slate-900">
          <Lightbulb className="h-4 w-4 text-blue-600" />
          Recommendations
        </h4>
        <ul className="mt-2 space-y-1.5 text-[13px] text-slate-600">
          {getRecommendations(currentData, comparisonData.current, selectedType).map((rec, index) => (
            <li key={index} className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
              <span>{rec}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

interface ComparisonBarProps {
  label: string
  amount: number
  percentage: number
  color: 'blue' | 'gray'
  isCurrent: boolean
}

function ComparisonBar({ label, amount, percentage, color, isCurrent }: ComparisonBarProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className={cn(
          'text-[13px] capitalize',
          isCurrent ? 'font-medium text-slate-900' : 'text-slate-600'
        )}>
          {label}
        </span>
        <span className={cn(
          'text-[13px] font-medium tabular-nums',
          isCurrent ? 'text-slate-900' : 'text-slate-600'
        )}>
          {formatCurrency(amount)}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-100">
        <div
          className={cn(
            'h-2 rounded-full transition-all duration-500',
            color === 'blue' && 'bg-blue-600',
            color === 'gray' && 'bg-slate-400'
          )}
          style={{ width: `${Math.min(100, percentage)}%` }}
        />
      </div>
    </div>
  )
}

interface SavingsInsightProps {
  title: string
  description: string
  type: 'positive' | 'negative' | 'neutral' | 'info'
}

function SavingsInsight({ title, description, type }: SavingsInsightProps) {
  // Icon colour carries the meaning; the row itself stays neutral.
  const iconColors = {
    positive: 'text-emerald-600',
    negative: 'text-red-600',
    neutral: 'text-slate-400',
    info: 'text-blue-600',
  }

  const iconComponents = {
    positive: CheckCircle,
    negative: AlertTriangle,
    neutral: Info,
    info: Lightbulb,
  }

  return (
    <div className="flex items-start gap-2.5 px-3 py-2.5">
      <div className={cn('mt-0.5 flex-shrink-0', iconColors[type])}>
        {(() => {
          const Icon = iconComponents[type]
          return <Icon className="h-4 w-4" />
        })()}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium text-slate-900">{title}</div>
        <div className="mt-0.5 text-xs leading-5 text-slate-600">{description}</div>
      </div>
    </div>
  )
}

// Selector Components
function ComparisonTypeSelector({
  value,
  onChange,
}: {
  value: ComparisonType
  onChange: (value: ComparisonType) => void
}) {
  const options: { value: ComparisonType; label: string }[] = [
    { value: 'total', label: 'Total' },
    { value: 'personal', label: 'Personal' },
    { value: 'group', label: 'Group' },
  ]

  return (
    <div className="segmented">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          data-active={value === option.value}
          aria-pressed={value === option.value}
          className="segmented-item h-6 px-2 text-xs"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function ComparisonPeriodSelector({
  value,
  onChange,
}: {
  value: ComparisonPeriod
  onChange: (value: ComparisonPeriod) => void
}) {
  const options: { value: ComparisonPeriod; label: string }[] = [
    { value: 'month', label: 'vs Month' },
    { value: 'quarter', label: 'vs Quarter' },
    { value: 'year', label: 'vs Year' },
  ]

  return (
    <div className="segmented">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          data-active={value === option.value}
          aria-pressed={value === option.value}
          className="segmented-item h-6 px-2 text-xs"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

// Helper Functions
function getPeriodLabel(period: ComparisonPeriod): string {
  switch (period) {
    case 'month': return 'last month'
    case 'quarter': return '6 months ago'
    case 'year': return 'last year'
  }
}

function getPeriodComparisonTitle(period: ComparisonPeriod): string {
  switch (period) {
    case 'month': return 'Month-over-Month'
    case 'quarter': return 'Six-Month'
    case 'year': return 'Year-over-Year'
  }
}

function getGroupVsPersonalInsight(current: { personal: number; group: number; total: number }): string {
  const groupPercentage = current.total > 0 ? (current.group / current.total) * 100 : 0
  
  if (groupPercentage > 60) {
    return 'Excellent use of group subscriptions for cost sharing'
  } else if (groupPercentage > 30) {
    return 'Good balance between personal and group subscriptions'
  } else if (groupPercentage > 10) {
    return 'Consider sharing more subscriptions with groups to save money'
  } else {
    return 'You could save significantly by joining or creating groups'
  }
}

function getGroupVsPersonalInsightType(current: { personal: number; group: number; total: number }): SavingsInsightProps['type'] {
  const groupPercentage = current.total > 0 ? (current.group / current.total) * 100 : 0
  return groupPercentage > 30 ? 'positive' : groupPercentage > 10 ? 'neutral' : 'negative'
}

function getSpendingTrendInsight(data: { change: number; changePercent: number }): string {
  if (Math.abs(data.changePercent) < 5) {
    return 'Your spending has remained stable'
  } else if (data.change > 0) {
    return `Spending increased by ${data.changePercent.toFixed(1)}% - review new subscriptions`
  } else {
    return `Great job reducing spending by ${Math.abs(data.changePercent).toFixed(1)}%`
  }
}

function getSpendingTrendInsightType(data: { change: number; changePercent: number }): SavingsInsightProps['type'] {
  if (Math.abs(data.changePercent) < 5) return 'neutral'
  return data.change > 0 ? 'negative' : 'positive'
}

function getCostEfficiencyInsight(metrics: DashboardMetrics): string {
  const totalMonthly = metrics.personalMonthly + metrics.groupMonthly
  const avgPerSub = metrics.activeSubscriptions > 0 ? totalMonthly / metrics.activeSubscriptions : 0
  
  if (avgPerSub < 10) {
    return 'Your average subscription cost is very reasonable'
  } else if (avgPerSub < 20) {
    return 'Average subscription cost is within normal range'
  } else {
    return 'Consider reviewing high-cost subscriptions for alternatives'
  }
}

function getRecommendations(
  currentData: { change: number; changePercent: number },
  current: { personal: number; group: number; total: number },
  _selectedType: ComparisonType
): string[] {
  const recommendations: string[] = []
  
  if (currentData.change > 0 && currentData.changePercent > 10) {
    recommendations.push('Review recent subscription additions that may be driving cost increases')
  }
  
  const groupPercentage = current.total > 0 ? (current.group / current.total) * 100 : 0
  if (groupPercentage < 20) {
    recommendations.push('Consider sharing Netflix, Spotify, or other services with family/friends')
  }
  
  if (current.total > 100) {
    recommendations.push('With high monthly costs, look for annual payment discounts')
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Keep monitoring your subscriptions regularly to maintain healthy spending')
  }
  
  return recommendations
}

function CostComparisonSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="text-center">
        <div className="h-8 bg-slate-100 rounded w-24 mx-auto mb-2"></div>
        <div className="h-4 bg-slate-100 rounded w-32 mx-auto mb-4"></div>
        <div className="h-6 bg-slate-100 rounded w-40 mx-auto"></div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="h-5 bg-slate-100 rounded w-32"></div>
          <div className="space-y-3">
            <div className="h-12 bg-slate-100 rounded"></div>
            <div className="h-12 bg-slate-100 rounded"></div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="h-5 bg-slate-100 rounded w-32"></div>
          <div className="space-y-3">
            <div className="h-16 bg-slate-100 rounded"></div>
            <div className="h-16 bg-slate-100 rounded"></div>
          </div>
        </div>
      </div>
    </div>
  )
}