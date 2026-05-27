export interface TranscriptionResponse {
  text: string
  language: string
  confidence: number
  duration_seconds: number
  provider: string
}

export interface LibrasTranslationResponse {
  glosses: string[]
  gloss_string: string
  provider: string
  model_version: string
  unknown_glosses: string[]
  fingerspell_fallback: string[]
}

export interface CulturalExpression {
  original: string
  type: 'ditado' | 'expressão' | 'saudação' | 'conceito cultural' | 'gíria'
  meaning: string
  libras_note: string
  formality: 'formal' | 'neutral' | 'informal'
  usage_context: string
}

export interface CulturalSSEEvent {
  type: 'expression' | 'summary' | 'done'
  // For expression events
  original?: string
  meaning?: string
  libras_note?: string
  formality?: string
  usage_context?: string
  // For summary events
  text?: string
  complexity?: string
}

export interface HealthResponse {
  status: string
  pytorch_loaded: boolean
  whisper_loaded: boolean
  slt_model_loaded: boolean
  vlibras_reachable: boolean
  anthropic_configured: boolean
  groq_configured: boolean
}

export interface ApiError {
  error: string
  detail: string
  request_id?: string
}
