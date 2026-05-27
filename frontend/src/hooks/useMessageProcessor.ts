'use client'
import { useCallback } from 'react'
import { transcribeAudio, translateToLibras, streamCulturalContext } from '@/lib/api'
import { useChatStore } from '@/store/chatStore'
import { useAvatarStore } from '@/store/avatarStore'
import { useAppStore } from '@/store/appStore'
import { blobToUrl } from '@/lib/audioUtils'
import type { CulturalSSEEvent } from '@/types/api'

/**
 * Orchestrates the full pipeline for a recorded audio blob:
 * 1. Add message to store
 * 2. Transcribe (Whisper)
 * 3. Translate to Libras (PyTorch SLT)
 * 4. Stream cultural context (Claude / Groq)
 * 5. Trigger avatar animation
 */
export function useMessageProcessor() {
  const { addMessage, setTranscription, setTranslation, addExpression, setSummary, setError } =
    useChatStore()
  const { setGlossQueue, setVisible } = useAvatarStore()
  const { showToast } = useAppStore()

  const processAudio = useCallback(
    async (blob: Blob, duration: number) => {
      const url = blobToUrl(blob)
      const msgId = addMessage(blob, url, duration)

      try {
        // Step 1: Transcribe
        const transcription = await transcribeAudio(blob)
        setTranscription(msgId, transcription)

        // Step 2: Translate to Libras
        const translation = await translateToLibras(transcription.text)
        setTranslation(msgId, translation)

        // Step 3: Start avatar animation
        setGlossQueue(translation.glosses)
        setVisible(true)

        // Step 4: Stream cultural context (non-blocking)
        streamCulturalContext(
          transcription.text,
          translation.glosses,
          (event: CulturalSSEEvent) => {
            if (event.type === 'expression' && event.original) {
              addExpression(msgId, {
                original: event.original,
                type: (event as any).expressionType || 'expressão',
                meaning: event.meaning || '',
                libras_note: event.libras_note || '',
                formality: (event.formality as any) || 'neutral',
                usage_context: event.usage_context || '',
              })
            } else if (event.type === 'summary' && event.text) {
              setSummary(msgId, event.text)
            }
          },
          (err) => {
            console.warn('Cultural context error:', err)
          }
        )
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro desconhecido'
        setError(msgId, message)
        showToast(`Erro: ${message}`)
      }
    },
    [addMessage, setTranscription, setTranslation, addExpression, setSummary, setError,
     setGlossQueue, setVisible, showToast]
  )

  return { processAudio }
}
