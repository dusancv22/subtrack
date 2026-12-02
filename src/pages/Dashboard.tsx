import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Lightbulb, Plus } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { 
  useDashboardMetrics, 
  useUpcomingPayments, 
  useOverduePayments,
  useSubscriptionStats,
  useDashboardAnalytics
} from '@/hooks/useDashboard'
import { useExpiringPaymentMethods } from '@/hooks/usePaymentMethods'
import { Button, LoadingSpinner } from '@/components/ui'
import { formatCurrency } from '@/utils'
import { shouldShowExpirationAlert } from '@/utils/payment-notifications'
import {
  SummaryCard,
  UpcomingSubscriptions,
  OverdueAlerts,
  SpendingAnalytics,
  QuickActions,
  ActivityFeed,
  HealthScore,
  SubscriptionTimeline,
  CostComparison,
  ExpiringCardsAlert,
  getDefaultQuickActions,
  generateMockActivity
} from '@/components/dashboard'

type DashboardView = 'overview' | 'analytics' | 'timeline'

export default function Dashboard() {
  const navigate = useNavigate()
  const { isLoading: authLoading, fullName } = useAuth()
  const [currentView, setCurrentView] = useState<DashboardView>('overview')
  const [timelineRange, setTimelineRange] = useState<7 | 14 | 30 | 60>(30)
  const [showExpiringAlert, setShowExpiringAlert] = useState(true)

  // Data hooks
  const { data: metrics, isLoading: metricsLoading, error: metricsError } = useDashboardMetrics()
  const { data: upcomingPayments, isLoading: upcomingLoading } = useUpcomingPayments(14)
  const { data: overduePayments, isLoading: overdueLoading } = useOverduePayments()
  const { isLoading: statsLoading } = useSubscriptionStats()
  const { isLoading: analyticsLoading } = useDashboardAnalytics()
  
  // Expiring payment methods (within 60 days)
  const { data: expiringCards } = useExpiringPaymentMethods(60)

  // Mock activity data (in real app, this would come from an API)
  const activityData = generateMockActivity()

  const isLoading = authLoading || metricsLoading || upcomingLoading || overdueLoading || statsLoading
  
  // Check if we should show expiring cards alert
  const shouldShowAlert = shouldShowExpirationAlert() && showExpiringAlert && expiringCards && expiringCards.length > 0
  
  const handleDismissExpiringAlert = () => {
    setShowExpiringAlert(false)
  }

  // Quick actions configuration
  const quickActions = getDefaultQuickActions({
    onAddSubscription: () => navigate('/subscriptions?action=add'),
    onCreateGroup: () => navigate('/groups?action=create'),
    onInviteMember: () => navigate('/groups?action=invite'),
    onViewSubscriptions: () => navigate('/subscriptions'),
    onViewGroups: () => navigate('/groups'),
    onViewAnalytics: () => setCurrentView('analytics'),
    overdueCount: overduePayments?.length || 0,
    upcomingCount: upcomingPayments?.length || 0,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  if (metricsError) {
    return (
      <div className="panel px-6 py-12 text-center">
        <div className="text-base font-semibold text-slate-900">Failed to load dashboard data</div>
        <p className="mt-1 text-sm text-slate-500">Please try refreshing the page</p>
      </div>
    )
  }

  if (!metrics) {
    return (
      <div className="panel px-6 py-12 text-center">
        <div className="text-base font-semibold text-slate-900">No data available</div>
        <p className="mt-1 text-sm text-slate-500">Start by adding your first subscription</p>
      </div>
    )
  }

  const totalMonthly = metrics.personalMonthly + metrics.groupMonthly
  // Metric cells sit inside one shared surface, separated by 1px hairlines.
  const metricCell = 'rounded-none border-0 shadow-none'

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="page-title">
            Welcome{fullName ? `, ${fullName.split(' ')[0]}` : ''}
          </h1>
          <p className="page-description">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        {/* View Selector */}
        <div className="segmented self-start sm:self-auto" role="group" aria-label="Dashboard view">
          {(['overview', 'analytics', 'timeline'] as const).map((view) => (
            <button
              key={view}
              onClick={() => setCurrentView(view)}
              data-active={currentView === view}
              aria-pressed={currentView === view}
              className="segmented-item capitalize"
            >
              {view}
            </button>
          ))}
        </div>
      </div>

      {/* Overdue Alerts - Always show if present */}
      {overduePayments && overduePayments.length > 0 && (
        <OverdueAlerts
          subscriptions={overduePayments}
          onResolve={(subscription) => {
            // In a real app, this would update the subscription
            console.log('Resolve subscription:', subscription.id)
          }}
          onViewDetails={(subscription) => {
            navigate(`/subscriptions?id=${subscription.id}`)
          }}
          maxDisplay={3}
        />
      )}

      {/* Expiring Cards Alert */}
      {shouldShowAlert && (
        <ExpiringCardsAlert
          expiringCards={expiringCards || []}
          onDismiss={handleDismissExpiringAlert}
        />
      )}

      {/* Summary metrics: one surface, hairline-divided cells */}
      <section
        aria-label="Summary"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 shadow-xs lg:grid-cols-5"
      >
        <SummaryCard
          title="Monthly total"
          value={formatCurrency(totalMonthly)}
          subtitle={`Personal ${formatCurrency(metrics.personalMonthly)}\nGroups ${formatCurrency(metrics.groupMonthly)}`}
          variant="currency"
          onClick={() => setCurrentView('analytics')}
          className={`${metricCell} col-span-2 lg:col-span-1`}
        />

        <SummaryCard
          title="Yearly total"
          value={formatCurrency(metrics.personalYearly + metrics.groupYearly)}
          subtitle={`Personal ${formatCurrency(metrics.personalYearly)}\nGroups ${formatCurrency(metrics.groupYearly)}`}
          variant="currency"
          className={metricCell}
        />

        <SummaryCard
          title="Active subscriptions"
          value={metrics.activeSubscriptions}
          subtitle={`Average ${formatCurrency(totalMonthly / Math.max(1, metrics.activeSubscriptions))} per subscription`}
          variant="count"
          onClick={() => navigate('/subscriptions')}
          className={metricCell}
        />

        <SummaryCard
          title="Due this week"
          value={metrics.dueThisWeek}
          subtitle={overduePayments && overduePayments.length > 0 ? `${overduePayments.length} overdue` : 'All up to date'}
          variant="trend"
          onClick={() => setCurrentView('timeline')}
          className={metricCell}
        />

        <SummaryCard
          title="Cards expiring"
          value={expiringCards?.length || 0}
          subtitle={expiringCards && expiringCards.length > 0
            ? `${expiringCards.filter(card => (card.days_until_expiration || 0) < 30).length} expiring within 30 days`
            : 'All cards valid'
          }
          variant="count"
          onClick={() => navigate('/payment-methods')}
          className={metricCell}
        />
      </section>

      {/* Main Content Area - Changes based on view */}
      {currentView === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left Column - 2/3 width */}
          <div className="space-y-6 lg:col-span-2">
            {/* Upcoming Subscriptions */}
            <UpcomingSubscriptions
              subscriptions={upcomingPayments || []}
              isLoading={upcomingLoading}
              limit={5}
              onViewAll={() => navigate('/subscriptions')}
              onEditSubscription={(subscription) => navigate(`/subscriptions?edit=${subscription.id}`)}
              onMarkAsPaid={(subscription) => {
                // In a real app, this would update the subscription
                console.log('Mark as paid:', subscription.id)
              }}
            />

            {/* Health Score */}
            <HealthScore
              metrics={metrics}
              overdueSubscriptions={overduePayments || []}
              upcomingSubscriptions={upcomingPayments || []}
              isLoading={metricsLoading}
            />

            {/* Spending Analytics */}
            <SpendingAnalytics
              metrics={metrics}
              isLoading={metricsLoading}
              showTrends={true}
            />
          </div>

          {/* Right Column - 1/3 width */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <QuickActions
              actions={quickActions}
              layout="grid"
              size="md"
            />

            {/* Activity Feed */}
            <ActivityFeed
              activities={activityData}
              maxItems={5}
              onMarkAsRead={(activityId) => {
                console.log('Mark as read:', activityId)
              }}
              onMarkAllAsRead={() => {
                console.log('Mark all as read')
              }}
              onViewDetails={(activity) => {
                console.log('View activity details:', activity)
              }}
            />
          </div>
        </div>
      )}

      {currentView === 'analytics' && (
        <div className="space-y-6">
          {/* Cost Comparison */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <CostComparison
              currentMetrics={metrics}
              isLoading={analyticsLoading}
            />

            <SpendingAnalytics
              metrics={metrics}
              isLoading={metricsLoading}
              showTrends={true}
            />
          </div>

          {/* Health Score - Full Width */}
          <HealthScore
            metrics={metrics}
            overdueSubscriptions={overduePayments || []}
            upcomingSubscriptions={upcomingPayments || []}
            isLoading={metricsLoading}
          />
        </div>
      )}

      {currentView === 'timeline' && (
        <div className="space-y-6">
          {/* Subscription Timeline */}
          <SubscriptionTimeline
            subscriptions={upcomingPayments || []}
            isLoading={upcomingLoading}
            timeRange={timelineRange}
            onTimeRangeChange={(range) => setTimelineRange(range as 7 | 14 | 30 | 60)}
            onSubscriptionClick={(subscription) => {
              navigate(`/subscriptions?id=${subscription.id}`)
            }}
          />

          {/* Secondary Timeline Features */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <UpcomingSubscriptions
                subscriptions={upcomingPayments?.slice(0, 10) || []}
                isLoading={upcomingLoading}
                onViewAll={() => navigate('/subscriptions')}
                showActions={false}
              />
            </div>

            <QuickActions
              actions={quickActions.slice(0, 6)}
              title="Quick actions"
              layout="list"
              size="sm"
            />
          </div>
        </div>
      )}

      {/* Bottom Section - Always Visible */}
      <section className="panel flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 ring-1 ring-blue-100">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Smart insights
            </h3>
            <ul className="mt-1.5 space-y-1 text-[13px] text-slate-600">
              {totalMonthly > 0 && (
                <>
                  <InsightItem>You're spending <span className="font-medium tabular-nums text-slate-900">{formatCurrency(totalMonthly)}</span> monthly across {metrics.activeSubscriptions} subscriptions</InsightItem>
                  {metrics.groupMonthly > 0 && (
                    <InsightItem>Great job using group subscriptions - you're saving money by sharing costs!</InsightItem>
                  )}
                  {overduePayments && overduePayments.length > 0 && (
                    <InsightItem>{overduePayments.length} subscription{overduePayments.length !== 1 ? 's are' : ' is'} overdue - consider updating payment methods</InsightItem>
                  )}
                  {metrics.dueThisWeek > 0 && (
                    <InsightItem>{metrics.dueThisWeek} subscription{metrics.dueThisWeek !== 1 ? 's' : ''} due this week - ensure sufficient funds</InsightItem>
                  )}
                </>
              )}
              {totalMonthly === 0 && (
                <InsightItem>Get started by adding your first subscription to track your spending and never miss a payment</InsightItem>
              )}
            </ul>
          </div>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2 pl-11 md:pl-0">
          <Button onClick={() => navigate('/subscriptions?action=add')}>
            <Plus />
            Add Subscription
          </Button>
          <Button variant="outline" onClick={() => navigate('/groups?action=create')}>
            Create Group
          </Button>
        </div>
      </section>
    </div>
  )
}

function InsightItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="mt-[7px] h-1 w-1 flex-shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
      <span>{children}</span>
    </li>
  )
}
