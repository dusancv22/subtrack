import { useMemo, useState } from 'react'
import { cn, formatCurrency, getRelativeTime } from '@/utils'
import { Badge } from '@/components/ui'
import { CalendarDays } from 'lucide-react'
import type { Subscription } from '@/types'

export interface SubscriptionTimelineProps {
  subscriptions: Subscription[]
  isLoading?: boolean
  error?: string
  timeRange?: 7 | 14 | 30 | 60
  onTimeRangeChange?: (range: number) => void
  onSubscriptionClick?: (subscription: Subscription) => void
  className?: string
}

interface TimelineEvent {
  id: string
  subscription: Subscription
  date: Date
  dayOffset: number
  urgency: 'overdue' | 'urgent' | 'warning' | 'normal'
}

export function SubscriptionTimeline({
  subscriptions,
  isLoading = false,
  error,
  timeRange = 30,
  onTimeRangeChange,
  onSubscriptionClick,
  className,
}: SubscriptionTimelineProps) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const timelineData = useMemo(() => {
    const now = new Date()
    const endDate = new Date(now.getTime() + timeRange * 24 * 60 * 60 * 1000)
    
    const events: TimelineEvent[] = subscriptions
      .filter(sub => {
        const billingDate = new Date(sub.next_billing_date)
        return billingDate <= endDate
      })
      .map(sub => {
        const billingDate = new Date(sub.next_billing_date)
        const dayOffset = Math.ceil((billingDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
        
        let urgency: TimelineEvent['urgency'] = 'normal'
        if (dayOffset < 0) urgency = 'overdue'
        else if (dayOffset <= 1) urgency = 'urgent'
        else if (dayOffset <= 7) urgency = 'warning'
        
        return {
          id: sub.id,
          subscription: sub,
          date: billingDate,
          dayOffset,
          urgency,
        }
      })
      .sort((a, b) => a.date.getTime() - b.date.getTime())

    // Group events by date
    const eventsByDate = new Map<string, TimelineEvent[]>()
    events.forEach(event => {
      const dateKey = event.date.toISOString().split('T')[0]
      if (!eventsByDate.has(dateKey)) {
        eventsByDate.set(dateKey, [])
      }
      eventsByDate.get(dateKey)!.push(event)
    })

    return {
      events,
      eventsByDate,
      totalCost: events.reduce((sum, event) => sum + event.subscription.cost, 0),
    }
  }, [subscriptions, timeRange])

  const plainHeader = (
    <div className="panel-header">
      <h2 className="panel-title">Payment timeline</h2>
    </div>
  )

  if (isLoading) {
    return (
      <section className={cn('panel', className)}>
        {plainHeader}
        <div className="p-5">
          <TimelineSkeleton />
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className={cn('panel', className)}>
        {plainHeader}
        <div className="px-5 py-10 text-center">
          <div className="text-sm font-medium text-red-600">Failed to load timeline</div>
          <div className="mt-1 text-xs text-slate-500">{error}</div>
        </div>
      </section>
    )
  }

  return (
    <section className={cn('panel', className)}>
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="panel-title">Payment timeline</h2>
          {timelineData.events.length > 0 && (
            <p className="mt-0.5 text-[13px] tabular-nums text-slate-500">
              {timelineData.events.length} upcoming payments, {formatCurrency(timelineData.totalCost)} total
            </p>
          )}
        </div>
        {onTimeRangeChange && (
          <TimeRangeSelector
            value={timeRange}
            onChange={onTimeRangeChange}
          />
        )}
      </div>

      <div className="p-5">
        {timelineData.events.length === 0 ? (
          <EmptyTimeline timeRange={timeRange} />
        ) : (
          <div className="space-y-5">
            {/* Timeline Visual */}
            <TimelineVisualization
              events={timelineData.events}
              timeRange={timeRange}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
            />

            {/* Event Details */}
            <div className="space-y-3">
              {Array.from(timelineData.eventsByDate.entries())
                .filter(([dateKey]) => !selectedDate || dateKey === selectedDate)
                .map(([dateKey, events]) => (
                  <TimelineDateGroup
                    key={dateKey}
                    date={dateKey}
                    events={events}
                    onSubscriptionClick={onSubscriptionClick}
                  />
                ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

interface TimelineVisualizationProps {
  events: TimelineEvent[]
  timeRange: number
  selectedDate: string | null
  onDateSelect: (date: string | null) => void
}

const URGENCY_DOT: Record<TimelineEvent['urgency'], string> = {
  overdue: 'bg-red-600',
  urgent: 'bg-amber-500',
  warning: 'bg-amber-500',
  normal: 'bg-blue-600',
}

function TimelineVisualization({
  events,
  timeRange,
  selectedDate,
  onDateSelect,
}: TimelineVisualizationProps) {
  const days = Array.from({ length: timeRange }, (_, i) => {
    const date = new Date()
    date.setDate(date.getDate() + i)
    return date
  })

  return (
    <div className="relative -mx-1">
      <div className="flex gap-1 overflow-x-auto px-1 pb-2">
        {days.map((day, index) => {
          const dateKey = day.toISOString().split('T')[0]
          const dayEvents = events.filter(event =>
            event.date.toISOString().split('T')[0] === dateKey
          )
          const isSelected = selectedDate === dateKey
          const hasEvents = dayEvents.length > 0
          const isToday = index === 0

          return (
            <button
              key={dateKey}
              onClick={() => onDateSelect(isSelected ? null : dateKey)}
              aria-pressed={isSelected}
              aria-label={`${day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${hasEvents ? `, ${dayEvents.length} payment${dayEvents.length !== 1 ? 's' : ''}` : ''}`}
              className={cn(
                'flex min-w-[48px] flex-shrink-0 flex-col items-center rounded-lg border px-1.5 py-2 transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isSelected
                  ? 'border-blue-600 bg-blue-50'
                  : hasEvents
                  ? 'border-slate-200 bg-white hover:border-slate-300'
                  : 'border-transparent hover:bg-slate-50'
              )}
            >
              <span className={cn('text-2xs font-medium', isToday ? 'text-blue-600' : 'text-slate-500')}>
                {isToday ? 'Today' : day.toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className={cn(
                'mt-0.5 text-sm font-semibold tabular-nums',
                hasEvents || isToday ? 'text-slate-900' : 'text-slate-400'
              )}>
                {day.getDate()}
              </span>
              <span className="mt-1 flex h-1.5 items-center gap-0.5">
                {dayEvents.slice(0, 3).map((event, i) => (
                  <span
                    key={i}
                    className={cn('h-1.5 w-1.5 rounded-full', URGENCY_DOT[event.urgency])}
                  />
                ))}
                {dayEvents.length > 3 && (
                  <span className="text-2xs font-medium leading-none text-slate-500">
                    +{dayEvents.length - 3}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface TimelineDateGroupProps {
  date: string
  events: TimelineEvent[]
  onSubscriptionClick?: (subscription: Subscription) => void
}

function TimelineDateGroup({
  date,
  events,
  onSubscriptionClick,
}: TimelineDateGroupProps) {
  const dateObj = new Date(date)
  const isToday = dateObj.toDateString() === new Date().toDateString()
  const totalCost = events.reduce((sum, event) => sum + event.subscription.cost, 0)

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-2">
        <div className="flex items-center gap-2">
          <h3 className="text-[13px] font-medium text-slate-900">
            {dateObj.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
            })}
          </h3>
          {isToday && (
            <Badge variant="default">Today</Badge>
          )}
        </div>
        <div className="text-xs tabular-nums text-slate-500">
          {events.length} payment{events.length !== 1 ? 's' : ''}, {formatCurrency(totalCost)}
        </div>
      </div>

      <ul className="divide-y divide-slate-100">
        {events.map((event) => (
          <TimelineEventCard
            key={event.id}
            event={event}
            onClick={onSubscriptionClick}
          />
        ))}
      </ul>
    </div>
  )
}

interface TimelineEventCardProps {
  event: TimelineEvent
  onClick?: (subscription: Subscription) => void
}

function TimelineEventCard({ event, onClick }: TimelineEventCardProps) {
  return (
    <li
      className={cn(
        'flex items-center justify-between gap-4 px-4 py-2.5 transition-colors',
        onClick && 'cursor-pointer hover:bg-slate-50'
      )}
      onClick={() => onClick?.(event.subscription)}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn('h-2 w-2 flex-shrink-0 rounded-full', URGENCY_DOT[event.urgency])} aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-slate-900">{event.subscription.name}</span>
            {event.subscription.group_id && (
              <Badge variant="group">Group</Badge>
            )}
          </div>
          {event.subscription.description && (
            <p className="truncate text-xs text-slate-500">{event.subscription.description}</p>
          )}
        </div>
      </div>
      <div className="flex-shrink-0 text-right">
        <div className="text-sm font-medium tabular-nums text-slate-900">{formatCurrency(event.subscription.cost)}</div>
        <div className={cn(
          'text-xs',
          event.urgency === 'overdue' && 'font-medium text-red-700',
          (event.urgency === 'urgent' || event.urgency === 'warning') && 'font-medium text-amber-700',
          event.urgency === 'normal' && 'text-slate-500'
        )}>
          {getRelativeTime(event.subscription.next_billing_date)}
        </div>
      </div>
    </li>
  )
}

interface TimeRangeSelectorProps {
  value: number
  onChange: (value: number) => void
}

function TimeRangeSelector({ value, onChange }: TimeRangeSelectorProps) {
  const options = [
    { value: 7, label: '7 days' },
    { value: 14, label: '14 days' },
    { value: 30, label: '30 days' },
    { value: 60, label: '60 days' },
  ]

  return (
    <div className="segmented self-start sm:self-auto">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          data-active={value === option.value}
          aria-pressed={value === option.value}
          className="segmented-item h-6 px-2.5 text-xs"
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function TimelineSkeleton() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="flex gap-1 overflow-x-auto">
        {[...Array(10)].map((_, i) => (
          <div key={i} className="h-16 w-12 flex-shrink-0 rounded-lg bg-slate-100"></div>
        ))}
      </div>
      <div className="space-y-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="rounded-lg border border-slate-100 p-4">
            <div className="mb-3 flex justify-between">
              <div className="h-3.5 w-32 rounded bg-slate-200/70"></div>
              <div className="h-3 w-20 rounded bg-slate-100"></div>
            </div>
            <div className="h-3.5 w-48 rounded bg-slate-100"></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function EmptyTimeline({ timeRange }: { timeRange: number }) {
  return (
    <div className="py-10 text-center">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
        <CalendarDays className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">No upcoming payments</h3>
      <p className="mt-1 text-sm text-slate-500">
        No subscriptions are due in the next {timeRange} days.
      </p>
    </div>
  )
}
