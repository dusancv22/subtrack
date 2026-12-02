import { cn } from '@/utils'

interface LogoProps {
  variant?: 'dark' | 'light' | 'icon-only'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

const sizeConfig = {
  sm: {
    container: 'h-7',
    icon: 'w-7 h-7 rounded-lg',
    glyph: 'w-[18px] h-[18px]',
    text: 'text-base',
    spacing: 'gap-2'
  },
  md: {
    container: 'h-8',
    icon: 'w-8 h-8 rounded-lg',
    glyph: 'w-5 h-5',
    text: 'text-lg',
    spacing: 'gap-2.5'
  },
  lg: {
    container: 'h-9',
    icon: 'w-9 h-9 rounded-[10px]',
    glyph: 'w-[22px] h-[22px]',
    text: 'text-xl',
    spacing: 'gap-2.5'
  },
  xl: {
    container: 'h-12',
    icon: 'w-12 h-12 rounded-xl',
    glyph: 'w-7 h-7',
    text: 'text-2xl',
    spacing: 'gap-3'
  }
}

const variantConfig = {
  dark: {
    icon: 'bg-blue-600 text-white shadow-xs',
    text: 'text-slate-900'
  },
  light: {
    icon: 'bg-white text-blue-600',
    text: 'text-white'
  },
  'icon-only': {
    icon: 'bg-blue-600 text-white shadow-xs',
    text: 'text-slate-900'
  }
}

/**
 * The SubTrack mark: a billing cycle drawn as an open ring, with a dot
 * marking the next charge where the ring opens.
 */
function LogoGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 5a7 7 0 1 0 6.06 3.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="15.6" cy="5.9" r="1.7" fill="currentColor" />
    </svg>
  )
}

export default function Logo({
  variant = 'dark',
  size = 'md',
  className
}: LogoProps) {
  const config = sizeConfig[size]
  const colors = variantConfig[variant]

  if (variant === 'icon-only') {
    return (
      <div className={cn('flex items-center', config.container, className)}>
        <div
          className={cn(
            'flex items-center justify-center',
            config.icon,
            colors.icon
          )}
          role="img"
          aria-label="SubTrack"
        >
          <LogoGlyph className={config.glyph} />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex items-center', config.spacing, config.container, className)}>
      <div
        className={cn(
          'flex flex-shrink-0 items-center justify-center',
          config.icon,
          colors.icon
        )}
        role="img"
        aria-label="SubTrack logo icon"
      >
        <LogoGlyph className={config.glyph} />
      </div>
      <span
        className={cn(
          'font-semibold tracking-tight',
          config.text,
          colors.text
        )}
      >
        SubTrack
      </span>
    </div>
  )
}
