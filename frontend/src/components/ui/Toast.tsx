'use client'
import { useEffect } from 'react'
import { useAppStore } from '@/store/appStore'

export function Toast() {
  const { toastMessage, clearToast } = useAppStore()

  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(clearToast, 4000)
    return () => clearTimeout(timer)
  }, [toastMessage, clearToast])

  if (!toastMessage) return null

  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 bg-red-600 text-white rounded-xl shadow-lg text-sm font-medium animate-in slide-in-from-bottom-4"
    >
      {toastMessage}
    </div>
  )
}
