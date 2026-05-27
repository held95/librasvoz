'use client'
import { AnimatePresence, motion } from 'framer-motion'
import { X, BookOpen } from 'lucide-react'
import { useAppStore } from '@/store/appStore'
import { useChatStore } from '@/store/chatStore'
import { ExpressionCard } from './ExpressionCard'

export function CulturalContextPanel() {
  const { isCulturalPanelOpen, activeMsgId, closeCulturalPanel } = useAppStore()
  const messages = useChatStore((s) => s.messages)

  const activeMessage = messages.find((m) => m.id === activeMsgId)

  return (
    <AnimatePresence>
      {isCulturalPanelOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/30 z-20 lg:hidden"
            onClick={closeCulturalPanel}
          />

          {/* Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 250 }}
            className="absolute right-0 top-0 bottom-0 w-80 bg-white dark:bg-gray-900 shadow-2xl z-30 flex flex-col"
            aria-label="Contexto cultural"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800">
              <BookOpen className="w-5 h-5 text-blue-500" />
              <h2 className="font-semibold text-sm flex-1">Contexto Cultural</h2>
              <button
                onClick={closeCulturalPanel}
                className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                aria-label="Fechar painel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {!activeMessage && (
                <p className="text-sm text-gray-400 text-center mt-8">
                  Nenhuma mensagem selecionada
                </p>
              )}

              {activeMessage?.culturalExpressions.map((expr, i) => (
                <ExpressionCard key={`${expr.original}-${i}`} expression={expr} />
              ))}

              {activeMessage?.culturalSummary && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl p-4 mt-2">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">
                    📝 Resumo cultural
                  </p>
                  <p className="text-sm text-blue-600 dark:text-blue-400">
                    {activeMessage.culturalSummary}
                  </p>
                </div>
              )}

              {activeMessage &&
                activeMessage.culturalExpressions.length === 0 &&
                !activeMessage.culturalSummary && (
                  <div className="text-center mt-8 space-y-2">
                    <div className="text-3xl">🔍</div>
                    <p className="text-sm text-gray-500">
                      Nenhuma expressão cultural especial detectada
                    </p>
                    <p className="text-xs text-gray-400">
                      Tente frases com ditados, saudações ou expressões regionais
                    </p>
                  </div>
                )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
