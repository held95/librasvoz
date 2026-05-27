import { create } from 'zustand'
import type { ChatMessage, MessageStatus } from '@/types/chat'
import type { CulturalExpression, LibrasTranslationResponse, TranscriptionResponse } from '@/types/api'

interface ChatStore {
  messages: ChatMessage[]
  addMessage: (blob: Blob, url: string, duration: number) => string
  updateStatus: (id: string, status: MessageStatus) => void
  setTranscription: (id: string, transcription: TranscriptionResponse) => void
  setTranslation: (id: string, translation: LibrasTranslationResponse) => void
  addExpression: (id: string, expression: CulturalExpression) => void
  setSummary: (id: string, summary: string) => void
  setError: (id: string, error: string) => void
  clearMessages: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  messages: [],

  addMessage: (blob, url, duration) => {
    const id = crypto.randomUUID()
    const message: ChatMessage = {
      id,
      audioBlob: blob,
      audioUrl: url,
      duration,
      timestamp: new Date(),
      status: 'transcribing',
      transcription: null,
      translation: null,
      culturalExpressions: [],
      culturalSummary: '',
      error: null,
    }
    set((s) => ({ messages: [...s.messages, message] }))
    return id
  },

  updateStatus: (id, status) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, status } : m)),
    })),

  setTranscription: (id, transcription) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, transcription, status: 'translating' } : m
      ),
    })),

  setTranslation: (id, translation) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, translation, status: 'ready' } : m
      ),
    })),

  addExpression: (id, expression) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id
          ? { ...m, culturalExpressions: [...m.culturalExpressions, expression] }
          : m
      ),
    })),

  setSummary: (id, summary) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, culturalSummary: summary } : m)),
    })),

  setError: (id, error) =>
    set((s) => ({
      messages: s.messages.map((m) =>
        m.id === id ? { ...m, error, status: 'error' } : m
      ),
    })),

  clearMessages: () => set({ messages: [] }),
}))
