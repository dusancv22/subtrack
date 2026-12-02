import React from 'react'
import { cn } from '@/lib/utils'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from './table'
import { Skeleton } from './skeleton'
import { Card, CardContent } from './card'
import { AlertTriangle, ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'

export interface DataTableColumn<T> {
  key: keyof T
  header: string
  sortable?: boolean
  render?: (value: any, item: T) => React.ReactNode
  className?: string
  headerClassName?: string
}

export interface DataTableProps<T> {
  data: T[]
  columns: DataTableColumn<T>[]
  isLoading?: boolean
  error?: string | null
  emptyState?: {
    icon?: React.ReactNode
    title: string
    description: string
    action?: React.ReactNode
  }
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  onSort?: (key: string) => void
  className?: string
  rowClassName?: (item: T) => string
  onRowClick?: (item: T) => void
}

export function DataTable<T extends { id: string | number }>({
  data,
  columns,
  isLoading = false,
  error,
  emptyState,
  sortBy,
  sortOrder,
  onSort,
  className,
  rowClassName,
  onRowClick,
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((_, index) => (
                  <TableHead key={index}>
                    <Skeleton className="h-4 w-full" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: 5 }, (_, index) => (
                <TableRow key={index}>
                  {columns.map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <Skeleton className="h-4 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h3 className="mb-1 text-base font-semibold text-slate-900">Error loading data</h3>
          <p className="max-w-md text-center text-sm text-slate-500">{error}</p>
        </CardContent>
      </Card>
    )
  }

  if (data.length === 0 && emptyState) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center px-6 py-14">
          {emptyState.icon && (
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500 shadow-xs [&_svg]:h-5 [&_svg]:w-5">
              {emptyState.icon}
            </div>
          )}
          <h3 className="mb-1 text-base font-semibold text-slate-900">
            {emptyState.title}
          </h3>
          <p className="mb-5 max-w-sm text-center text-sm text-slate-500">
            {emptyState.description}
          </p>
          {emptyState.action}
        </CardContent>
      </Card>
    )
  }

  const handleSort = (key: string) => {
    if (onSort) {
      onSort(key)
    }
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={String(column.key)}
                  className={cn(
                    column.sortable && 'cursor-pointer select-none transition-colors hover:text-slate-900',
                    column.sortable && sortBy === String(column.key) && 'text-slate-900',
                    column.headerClassName
                  )}
                  onClick={() => column.sortable && handleSort(String(column.key))}
                >
                  <div className="inline-flex items-center gap-1">
                    <span>{column.header}</span>
                    {column.sortable && (
                      sortBy === String(column.key) ? (
                        sortOrder === 'asc' ? (
                          <ChevronUp className="h-3.5 w-3.5 text-slate-500" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                        )
                      ) : (
                        <ChevronsUpDown className="h-3.5 w-3.5 text-slate-300" />
                      )
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow
                key={item.id}
                className={cn(
                  onRowClick && 'cursor-pointer',
                  rowClassName?.(item)
                )}
                onClick={() => onRowClick?.(item)}
              >
                {columns.map((column) => (
                  <TableCell
                    key={String(column.key)}
                    className={cn(
                      'text-sm',
                      column.className
                    )}
                  >
                    {column.render
                      ? column.render(item[column.key], item)
                      : String(item[column.key] || '')
                    }
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}