'use client'
import { useRef } from 'react'
import { Play, Pause, BookOpen, AlertCircle, Clock } from 'lucide-react'
import { cn } from '@/lib/cn'
import { TranscriptDisplay } from '@/components/ui/TranscriptDisplay'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'
import { useAppStore } from '@/store/appStore'
import { formatDuration } from '@/lib/audioUtils'
import type { ChatMessage } from '@/types/chat'

interface Props {
  message: ChatMessage
}

export function MessageBubble({ message }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const { openCulturalPanel } = useAppStore()

  const hasExpressions = message.culturalExpressions.length > 0

  const togglePlay = () => {
    const audio = audioRef.current
    if (!audio) return
    audio.paused ? audio.play() : audio.pause()
  }

  return (
    <div
      className="flex justify-end px-4 py-1.5"
      data-testid={`message-${message.id}`}
    >
      <div
        className={cn(
          'max-w-[75%] rounded-2xl rounded-br-sm px-4 py-2.5 shadow-sm space-y-2',
          'bg-[#DCF8C6] dark:bg-[#075E54]'
        )}
      >
        {/* Audio player row */}
        <div className="flex items-center gap-3">
          <button
            onClick={togglePlay}
            disabled={!message.audioUrl}
            className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center text-white hover:bg-green-600 transition-colors flex-shrink-0"
            aria-label="Reproduzir áudio"
          >
            <Play className="w-4 h-4" />
          </button>

          {/* Fake static waveform */}
          <div className="flex items-center gap-0.5 flex-1" aria-hidden>
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className="bg-green-400 rounded-full w-1"
                style={{ height: `${8 + Math.sin(i * 0.8) * 10 + Math.random() * 6}px` }}
              />
            ))}
          </div>

          <span className="text-xs text-gray-500 flex-shrink-0">
            {formatDuration(message.duration)}
          </span>

          {message.audioUrl && (
            <audio ref={audioRef} src={message.audioUrl} preload="none" className="hidden" />
          )}
        </div>

        {/* Status + content */}
        {message.status === 'transcribing' && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <LoadingSpinner size="sm" className="text-green-500" />
            <span>Transcrevendo com Whisper…</span>
          </div>
        )}

        {message.status === 'translating' && (
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <LoadingSpinner size="sm" className="text-blue-500" />
            <span>Traduzindo para Libras…</span>
          </div>
        )}

        {message.status === 'ready' && message.transcription && (
          <>
            <TranscriptDisplay
              transcription={message.transcription}
              translation={message.translation}
            />

            {hasExpressions && (
              <button
                onClick={() => openCulturalPanel(message.id)}
                className="flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-300 hover:underline"
                aria-label="Ver contexto cultural"
              >
                <BookOpen className="w-3.5 h-3.5" />
                {message.culturalExpressions.length} expressão(ões) cultural(is)
              </button>
            )}
          </>
        )}

        {message.status === 'error' && (
          <div className="flex items-center gap-2 text-xs text-red-600">
            <AlertCircle className="w-4 h-4" />
            <span>{message.error}</span>
          </div>
        )}

        {/* Timestamp */}
        <div className="flex justify-end">
          <span className="text-xs text-gray-400">
            {message.timestamp.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
      </div>
    </div>
  )
}
