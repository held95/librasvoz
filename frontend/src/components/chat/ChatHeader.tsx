'use client'
import { useEffect } from 'react'
import { checkHealth } from '@/lib/api'
import { useAppStore } from '@/store/appStore'
import { StatusBadge } from '@/components/ui/StatusBadge'

export function ChatHeader() {
  const { backendStatus, setBackendStatus } = useAppStore()

  useEffect(() => {
    const check = async () => {
      try {
        await checkHealth()
        setBackendStatus('ok')
      } catch {
        setBackendStatus('error')
      }
    }
    check()
    const interval = setInterval(check, 30_000) // Re-check every 30s
    return () => clearInterval(interval)
  }, [setBackendStatus])

  return (
    <header className="flex items-center gap-3 px-4 py-3 bg-[#075E54] text-white shadow-md">
      <div className="w-10 h-10 rounded-full bg-green-400 flex items-center justify-center text-xl flex-shrink-0">
        🤟
      </div>
      <div className="flex-1 min-w-0">
        <h1 className="font-semibold text-sm leading-tight">LibrasVoz</h1>
        <div className="text-xs opacity-75">
          <StatusBadge status={backendStatus} />
        </div>
      </div>
      <div className="text-xs opacity-60 hidden sm:block">
        Português → Libras
      </div>
    </header>
  )
}
