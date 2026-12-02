import { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, CreditCard, Users, Settings, LogOut, User, Wallet, ChevronsUpDown } from 'lucide-react'
import { useAuth } from '../hooks/use-auth'
import { useExpiringPaymentMethods } from '../hooks/usePaymentMethods'
import { Button } from './ui/button'
import { NotificationBadge } from './ui/notification-badge'
import Logo from './ui/Logo'
import { cn } from '@/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface LayoutProps {
  children: ReactNode
}

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: BarChart3 },
  { name: 'Subscriptions', href: '/subscriptions', icon: CreditCard },
  { name: 'Payment Methods', href: '/payment-methods', icon: Wallet },
  { name: 'Groups', href: '/groups', icon: Users },
  { name: 'Settings', href: '/settings', icon: Settings },
]

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  // Get expiring payment methods count for badge
  const { data: expiringPaymentMethods = [] } = useExpiringPaymentMethods(30)

  const handleSignOut = async () => {
    await signOut()
    navigate('/sign-in')
  }

  const displayName = user?.email?.split('@')[0] || 'User'
  const initial = displayName.charAt(0).toUpperCase()

  return (
    <div className="flex h-screen bg-canvas">
      {/* Sidebar */}
      <aside className="hidden w-60 flex-shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
        {/* Logo */}
        <div className="flex h-16 items-center px-5">
          <Link
            to="/dashboard"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Logo size="sm" />
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-0.5 px-3 py-2" aria-label="Main">
          {navigation.map((item) => {
            const isActive = location.pathname === item.href
            const showBadge = item.name === 'Payment Methods' && expiringPaymentMethods.length > 0

            return (
              <Link
                key={item.name}
                to={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'group flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive
                    ? 'bg-slate-100 text-slate-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                )}
              >
                <item.icon
                  className={cn(
                    'h-4 w-4 flex-shrink-0 transition-colors',
                    isActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-500'
                  )}
                />
                <span className="flex-1 truncate">{item.name}</span>
                {showBadge && (
                  <NotificationBadge
                    className="ml-0"
                    count={expiringPaymentMethods.length}
                    aria-label={`${expiringPaymentMethods.length} expiring payment method${expiringPaymentMethods.length !== 1 ? 's' : ''}`}
                  />
                )}
              </Link>
            )
          })}
        </nav>

        {/* User Profile */}
        <div className="border-t border-slate-200 p-3">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-auto w-full justify-start gap-3 px-2 py-2 text-left">
                <span
                  className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white"
                  aria-hidden="true"
                >
                  {initial}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-slate-900">
                    {displayName}
                  </span>
                  {user?.email && (
                    <span className="block truncate text-xs font-normal text-slate-500">
                      {user.email}
                    </span>
                  )}
                </span>
                <ChevronsUpDown className="text-slate-400" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start" side="top">
              <DropdownMenuLabel>My Account</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => navigate('/settings')}>
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleSignOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile header */}
        <div className="border-b border-slate-200 bg-white md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/dashboard" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Logo size="sm" />
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="Open account menu">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                    {user?.email ? initial : <User className="h-4 w-4" />}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{user?.email || 'My Account'}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/settings')}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile navigation */}
          <nav
            className="flex gap-1 overflow-x-auto px-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Main"
          >
            {navigation.map((item) => {
              const isActive = location.pathname === item.href
              const showBadge = item.name === 'Payment Methods' && expiringPaymentMethods.length > 0

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex h-11 flex-shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
                    isActive
                      ? 'border-blue-600 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  )}
                >
                  <item.icon className={cn('h-4 w-4', isActive ? 'text-blue-600' : 'text-slate-400')} />
                  <span>{item.name}</span>
                  {showBadge && (
                    <NotificationBadge
                      className="ml-0"
                      count={expiringPaymentMethods.length}
                      aria-label={`${expiringPaymentMethods.length} expiring payment method${expiringPaymentMethods.length !== 1 ? 's' : ''}`}
                    />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
