import { ReactNode } from 'react'
import { cn } from '@/utils'
import AuthBranding from './AuthBranding'

interface AuthLayoutProps {
  children: ReactNode
  showBranding?: boolean
}

export default function AuthLayout({ 
  children, 
  showBranding = true 
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-white overflow-hidden">
      <div className="grid lg:grid-cols-5 md:grid-cols-2 grid-cols-1 min-h-screen">
        {/* Branding Panel - Left Side */}
        {showBranding && (
          <div className="lg:col-span-2 md:col-span-1 relative">
            <div 
              className={cn(
                "h-full animate-fade-in-up",
                "md:h-full"
              )}
              style={{ 
                animationDelay: '0.1s',
                animationFillMode: 'both'
              }}
            >
              <AuthBranding />
            </div>
          </div>
        )}

        {/* Form Panel - Right Side */}
        <div className={cn(
          showBranding ? "lg:col-span-3 md:col-span-1" : "col-span-full",
          "relative flex items-center justify-center px-5 py-10 sm:p-8 lg:p-12"
        )}>
          <div 
            className="w-full max-w-sm animate-fade-in-up"
            style={{ 
              animationDelay: '0.3s',
              animationFillMode: 'both'
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}