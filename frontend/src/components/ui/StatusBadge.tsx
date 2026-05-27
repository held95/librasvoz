import { cn } from '@/lib/cn'

interface Props {
  status: 'unknown' | 'ok' | 'error'
}

export function StatusBadge({ status }: Props) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-gray-500">
      <span
        className={cn(
          'w-2 h-2 rounded-full',
          status === 'ok' && 'bg-green-500 animate-pulse',
          status === 'error' && 'bg-red-500',
          status === 'unknown' && 'bg-gray-400'
        )}
      />
      {status === 'ok' ? 'Backend online' : status === 'error' ? 'Backend offline' : 'Conectando…'}
    </div>
  )
}
