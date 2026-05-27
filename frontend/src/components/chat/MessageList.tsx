'use client'
import { useEffect, useRef } from 'react'
import { useChatStore } from '@/store/chatStore'
import { MessageBubble } from './MessageBubble'

export function MessageList() {
  const messages = useChatStore((s) => s.messages)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="text-6xl">🤟</div>
        <div>
          <h2 className="text-lg font-semibold text-gray-700 dark:text-gray-200">
            Bem-vindo ao LibrasVoz
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Segure o botão do microfone e grave uma mensagem de voz.
            <br />
            Um avatar traduzirá para Libras em tempo real.
          </p>
        </div>
        <div className="text-xs text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-xl px-4 py-3 max-w-xs">
          💡 Experimente: <em>&quot;Boa tarde, tudo bem?&quot;</em> ou um ditado como{' '}
          <em>&quot;Quem não arrisca não petisca&quot;</em>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto py-2" role="log" aria-label="Mensagens">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
