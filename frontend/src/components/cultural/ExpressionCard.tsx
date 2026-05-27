import type { CulturalExpression } from '@/types/api'
import { cn } from '@/lib/cn'

const TYPE_COLORS: Record<string, string> = {
  ditado: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
  expressão: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  saudação: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  'conceito cultural': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
  gíria: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
}

const TYPE_EMOJI: Record<string, string> = {
  ditado: '📚',
  expressão: '💬',
  saudação: '👋',
  'conceito cultural': '🇧🇷',
  gíria: '😄',
}

interface Props {
  expression: CulturalExpression
}

export function ExpressionCard({ expression }: Props) {
  const colorClass = TYPE_COLORS[expression.type] ?? TYPE_COLORS['expressão']
  const emoji = TYPE_EMOJI[expression.type] ?? '💬'

  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 space-y-2 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-sm text-gray-800 dark:text-gray-100">
          {emoji} &quot;{expression.original}&quot;
        </h3>
        <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0', colorClass)}>
          {expression.type}
        </span>
      </div>

      <p className="text-sm text-gray-600 dark:text-gray-300">{expression.meaning}</p>

      {expression.libras_note && (
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-3">
          <p className="text-xs font-semibold text-green-700 dark:text-green-300 mb-1">
            🤟 Em Libras:
          </p>
          <p className="text-xs text-green-600 dark:text-green-400">{expression.libras_note}</p>
        </div>
      )}

      {expression.usage_context && (
        <p className="text-xs text-gray-400">{expression.usage_context}</p>
      )}
    </div>
  )
}
