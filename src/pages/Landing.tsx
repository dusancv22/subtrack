import { useAuth } from '@/hooks/use-auth'
import { Link, Navigate } from 'react-router-dom'
import { LandingNavbar } from '@/components/landing/LandingNavbar'
import { HeroSection } from '@/components/landing/HeroSection'
import BenefitsSection from '@/components/landing/BenefitsSection'
import HowItWorksSection from '@/components/landing/HowItWorksSection'
import { PricingSection } from '@/components/landing/PricingSection'
import { CTASection } from '@/components/landing/CTASection'
import Logo from '@/components/ui/Logo'

export default function Landing() {
  const { isAuthenticated, isLoading } = useAuth()

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600"></div>
      </div>
    )
  }

  // Redirect authenticated users to dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* This is a portfolio demo: the marketing figures below are not real data. */}
      <div
        role="note"
        className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-900"
      >
        Demo content: user counts, ratings, savings figures, security badges, plans
        and some listed features (such as reminders, bank sync, mobile apps and CSV
        export) are placeholders, not real data.
      </div>
      <LandingNavbar />
      <main>
        <HeroSection />
        <BenefitsSection />
        <HowItWorksSection />
        <PricingSection />
        <CTASection />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between md:px-8">
          <Logo size="sm" />
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500" aria-label="Footer">
            <a href="#benefits" className="hover:text-slate-900">Features</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <Link to="/sign-in" className="hover:text-slate-900">Sign In</Link>
            <Link to="/sign-up" className="hover:text-slate-900">Get Started Free</Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
