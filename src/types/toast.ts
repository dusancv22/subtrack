import * as React from "react"
import type { ToastActionElement } from "@/components/ui/toast"

// Toast variant types
export type ToastVariant = "default" | "success" | "error" | "warning" | "info" | "destructive"

// Extended toast configuration
export interface ToastConfig {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
  variant?: ToastVariant
  duration?: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

// Toast options for convenience methods
export interface ToastOptions {
  title?: React.ReactNode
  description?: React.ReactNode
  action?: ToastActionElement
  duration?: number
}

// Toast state management types
export interface ToastState {
  toasts: ToastConfig[]
}

// Toast action types
export type ToastAction = 
  | { type: "ADD_TOAST"; toast: ToastConfig }
  | { type: "UPDATE_TOAST"; toast: Partial<ToastConfig> }
  | { type: "DISMISS_TOAST"; toastId?: string }
  | { type: "REMOVE_TOAST"; toastId?: string }

// Toast hook return type
export interface UseToastReturn extends ToastState {
  toast: (options: ToastOptions & { variant?: ToastVariant; duration?: number }) => {
    id: string
    dismiss: () => void
    update: (props: ToastConfig) => void
  }
  dismiss: (toastId?: string) => void
}

// Toast provider context type
export interface ToastProviderState {
  toasts: ToastConfig[]
  addToast: (toast: Omit<ToastConfig, "id">) => string
  removeToast: (toastId: string) => void
  dismissToast: (toastId: string) => void
}