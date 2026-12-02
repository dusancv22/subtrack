/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Supabase Configuration
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON_KEY: string
  
  // Application Settings
  readonly NODE_ENV: 'development' | 'test' | 'production'
  readonly VITE_APP_URL?: string
  readonly VITE_APP_NAME?: string
  readonly VITE_APP_VERSION?: string
  
  // Security Configuration
  readonly VITE_CSP_ENABLED?: string
  readonly VITE_ERROR_REPORTING_ENABLED?: string
  readonly VITE_LOG_LEVEL?: string
  
  // Performance & CDN
  readonly VITE_SW_ENABLED?: string
  readonly VITE_CDN_URL?: string
  
  // Analytics and Monitoring
  readonly VITE_ANALYTICS_ID?: string
  readonly VITE_GOOGLE_ANALYTICS_ID?: string
  readonly VITE_SENTRY_DSN?: string
  readonly VITE_MIXPANEL_TOKEN?: string
  
  // Development/Testing
  readonly VITE_DEBUG_ENABLED?: string
  readonly VITE_ENABLE_TEST_DATA?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Global constants defined in vite.config.ts
declare const __APP_VERSION__: string
declare const __BUILD_TIME__: string
declare const __BUILD_MODE__: string