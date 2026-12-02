/**
 * Enhanced localStorage utilities with error handling and type safety
 */

export interface StorageItem<T> {
  value: T
  timestamp: number
  expiresAt?: number
}

/**
 * Get item from localStorage with optional expiration check
 */
export function getLocalStorageItem<T>(
  key: string, 
  defaultValue?: T,
  checkExpiration = false
): T | null {
  try {
    const item = localStorage.getItem(key)
    if (!item) {
      return defaultValue || null
    }

    const parsed = JSON.parse(item) as StorageItem<T>
    
    // Check if item has expired
    if (checkExpiration && parsed.expiresAt && Date.now() > parsed.expiresAt) {
      localStorage.removeItem(key)
      return defaultValue || null
    }

    return parsed.value
  } catch (error) {
    console.warn(`Error reading from localStorage (key: ${key}):`, error)
    return defaultValue || null
  }
}

/**
 * Set item in localStorage with optional expiration
 */
export function setLocalStorageItem<T>(
  key: string, 
  value: T, 
  expirationHours?: number
): boolean {
  try {
    const item: StorageItem<T> = {
      value,
      timestamp: Date.now(),
      ...(expirationHours && { expiresAt: Date.now() + (expirationHours * 60 * 60 * 1000) })
    }

    localStorage.setItem(key, JSON.stringify(item))
    return true
  } catch (error) {
    console.warn(`Error writing to localStorage (key: ${key}):`, error)
    return false
  }
}

/**
 * Remove item from localStorage
 */
export function removeLocalStorageItem(key: string): boolean {
  try {
    localStorage.removeItem(key)
    return true
  } catch (error) {
    console.warn(`Error removing from localStorage (key: ${key}):`, error)
    return false
  }
}

/**
 * Clear all items from localStorage
 */
export function clearLocalStorage(): boolean {
  try {
    localStorage.clear()
    return true
  } catch (error) {
    console.warn('Error clearing localStorage:', error)
    return false
  }
}

/**
 * Check if localStorage is available
 */
export function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__localStorage_test__'
    localStorage.setItem(testKey, 'test')
    localStorage.removeItem(testKey)
    return true
  } catch {
    return false
  }
}

/**
 * Get all keys from localStorage
 */
export function getLocalStorageKeys(): string[] {
  try {
    return Object.keys(localStorage)
  } catch (error) {
    console.warn('Error getting localStorage keys:', error)
    return []
  }
}

/**
 * Get localStorage usage statistics
 */
export function getLocalStorageStats() {
  try {
    let totalSize = 0
    const keys = Object.keys(localStorage)
    
    keys.forEach(key => {
      const value = localStorage.getItem(key) || ''
      totalSize += key.length + value.length
    })

    return {
      keyCount: keys.length,
      totalSize: totalSize,
      totalSizeKB: Math.round(totalSize / 1024 * 100) / 100,
      isNearLimit: totalSize > 4 * 1024 * 1024 // 4MB threshold
    }
  } catch (error) {
    console.warn('Error getting localStorage stats:', error)
    return {
      keyCount: 0,
      totalSize: 0,
      totalSizeKB: 0,
      isNearLimit: false
    }
  }
}

// Application-specific storage keys
export const StorageKeys = {
  // Alert dismissal tracking
  EXPIRING_CARDS_ALERT_DISMISSED: 'expiringCardsAlertDismissed',
  
  // User preferences
  DASHBOARD_VIEW_PREFERENCE: 'dashboardViewPreference',
  TABLE_SORT_PREFERENCES: 'tableSortPreferences',
  
  // Theme and UI
  THEME_PREFERENCE: 'themePreference',
  SIDEBAR_COLLAPSED: 'sidebarCollapsed',
  
  // Form data (temporary)
  DRAFT_SUBSCRIPTION: 'draftSubscription',
  DRAFT_PAYMENT_METHOD: 'draftPaymentMethod',
  
  // Cache keys
  RECENT_SEARCHES: 'recentSearches',
  QUICK_ACTIONS_USAGE: 'quickActionsUsage'
} as const

/**
 * Typed helpers for specific storage operations
 */

// Alert dismissal helpers
export function isAlertDismissed(alertType: keyof typeof StorageKeys): boolean {
  const dismissed = getLocalStorageItem<string>(alertType)
  if (!dismissed) return false
  
  const dismissedTime = new Date(dismissed).getTime()
  const now = Date.now()
  const twentyFourHours = 24 * 60 * 60 * 1000
  
  return (now - dismissedTime) < twentyFourHours
}

export function dismissAlert(alertType: keyof typeof StorageKeys): boolean {
  return setLocalStorageItem(alertType, new Date().toISOString())
}

// User preference helpers
export function getUserPreference<T>(key: keyof typeof StorageKeys, defaultValue: T): T {
  return getLocalStorageItem(key, defaultValue) as T
}

export function setUserPreference<T>(key: keyof typeof StorageKeys, value: T): boolean {
  return setLocalStorageItem(key, value)
}

// Cache helpers with expiration
export function getCachedData<T>(key: string, defaultValue?: T): T | null {
  return getLocalStorageItem(key, defaultValue, true)
}

export function setCachedData<T>(key: string, value: T, expirationHours = 24): boolean {
  return setLocalStorageItem(key, value, expirationHours)
}

// Cleanup expired items
export function cleanupExpiredItems(): number {
  let cleanedCount = 0
  
  try {
    const keys = getLocalStorageKeys()
    
    keys.forEach(key => {
      try {
        const item = localStorage.getItem(key)
        if (!item) return
        
        const parsed = JSON.parse(item) as StorageItem<any>
        if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
          localStorage.removeItem(key)
          cleanedCount++
        }
      } catch {
        // If we can't parse the item, it might be from another format
        // Leave it alone to avoid breaking other functionality
      }
    })
  } catch (error) {
    console.warn('Error during localStorage cleanup:', error)
  }
  
  return cleanedCount
}