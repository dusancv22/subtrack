import { } from 'react'
import { useGroupStats } from '@/hooks/useGroups'
import { LoadingSpinner, ErrorMessage } from '@/components/ui'
import type { Group } from '@/types'

interface GroupStatsProps {
  group: Group
  variant?: 'card' | 'inline' | 'detailed'
}

export function GroupStats({ group, variant = 'card' }: GroupStatsProps) {
  const { data: stats, isLoading, error } = useGroupStats(group.id)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount)
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <LoadingSpinner size="small" />
        <span className="ml-2 text-sm text-gray-600">Loading stats...</span>
      </div>
    )
  }

  if (error) {
    return (
      <ErrorMessage 
        message="Failed to load group statistics"
      />
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-4">
        <p className="text-sm text-gray-500">No statistics available</p>
      </div>
    )
  }

  if (variant === 'inline') {
    return (
      <div className="flex items-center space-x-4 text-sm text-gray-600">
        <div className="flex items-center space-x-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
          </svg>
          <span>{stats.memberCount} members</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
          </svg>
          <span>{stats.subscriptionCount} subscriptions</span>
        </div>
        
        <div className="flex items-center space-x-1">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
          </svg>
          <span>{formatCurrency(stats.totalMonthlyCost)}/mo</span>
        </div>
      </div>
    )
  }

  if (variant === 'detailed') {
    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-blue-600">Total Members</p>
                <p className="text-2xl font-bold text-blue-900">{stats.memberCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-green-50 p-4 rounded-lg border border-green-200">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-green-600">Active Subscriptions</p>
                <p className="text-2xl font-bold text-green-900">{stats.subscriptionCount}</p>
              </div>
            </div>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <svg className="w-5 h-5 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-purple-600">Monthly Total</p>
                <p className="text-2xl font-bold text-purple-900">{formatCurrency(stats.totalMonthlyCost)}</p>
              </div>
            </div>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
            <div className="flex items-center">
              <div className="p-2 bg-orange-100 rounded-lg">
                <svg className="w-5 h-5 text-orange-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.317-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.317.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-orange-600">Yearly Total</p>
                <p className="text-2xl font-bold text-orange-900">{formatCurrency(stats.totalYearlyCost)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Cost Per Member */}
        {stats.memberCount > 0 && (
          <div className="bg-gray-50 p-6 rounded-lg border border-gray-200">
            <h4 className="text-lg font-medium text-gray-900 mb-4">Cost Per Member</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600">
                  {formatCurrency(stats.totalMonthlyCost / stats.memberCount)}
                </div>
                <p className="text-sm text-gray-600 mt-1">per member monthly</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-orange-600">
                  {formatCurrency(stats.totalYearlyCost / stats.memberCount)}
                </div>
                <p className="text-sm text-gray-600 mt-1">per member yearly</p>
              </div>
            </div>
          </div>
        )}

        {/* Additional Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <h5 className="text-sm font-medium text-gray-900 mb-2">Average per Subscription</h5>
            <p className="text-lg font-semibold text-gray-600">
              {stats.subscriptionCount > 0 
                ? formatCurrency(stats.totalMonthlyCost / stats.subscriptionCount)
                : '$0.00'
              }
              <span className="text-sm text-gray-500 ml-1">monthly</span>
            </p>
          </div>

          <div className="bg-white p-4 rounded-lg border border-gray-200">
            <h5 className="text-sm font-medium text-gray-900 mb-2">Yearly Savings</h5>
            <p className="text-lg font-semibold text-green-600">
              {formatCurrency((stats.totalMonthlyCost * 12) - stats.totalYearlyCost)}
              <span className="text-sm text-gray-500 ml-1">potential</span>
            </p>
          </div>
        </div>
      </div>
    )
  }

  // Default card variant
  return (
    <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
      <h4 className="text-sm font-medium text-gray-900 mb-3">Group Statistics</h4>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.memberCount}</div>
          <p className="text-xs text-gray-600">Members</p>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">{stats.subscriptionCount}</div>
          <p className="text-xs text-gray-600">Subscriptions</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-2 bg-purple-50 rounded">
          <div className="text-lg font-semibold text-purple-600">
            {formatCurrency(stats.totalMonthlyCost)}
          </div>
          <p className="text-xs text-gray-600">Monthly</p>
        </div>
        <div className="text-center p-2 bg-orange-50 rounded">
          <div className="text-lg font-semibold text-orange-600">
            {formatCurrency(stats.totalYearlyCost)}
          </div>
          <p className="text-xs text-gray-600">Yearly</p>
        </div>
      </div>

      {stats.memberCount > 0 && (
        <div className="mt-3 pt-3 border-t border-gray-100 text-center">
          <p className="text-xs text-gray-600">
            {formatCurrency(stats.totalMonthlyCost / stats.memberCount)} per member monthly
          </p>
        </div>
      )}
    </div>
  )
}