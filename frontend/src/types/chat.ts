import type { CulturalExpression, LibrasTranslationResponse, TranscriptionResponse } from './api'

export type MessageStatus = 'recording' | 'transcribing' | 'translating' | 'ready' | 'error'

export interface ChatMessage {
  id: string
  audioBlob: Blob | null
  audioUrl: string | null
  duration: number
  timestamp: Date
  status: MessageStatus
  transcription: TranscriptionResponse | null
  translation: LibrasTranslationResponse | null
  culturalExpressions: CulturalExpression[]
  culturalSummary: string
  error: string | null
}
