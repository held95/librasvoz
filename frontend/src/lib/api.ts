import axios from 'axios'
import type {
  CulturalSSEEvent,
  HealthResponse,
  LibrasTranslationResponse,
  TranscriptionResponse,
} from '@/types/api'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 60_000,
})

apiClient.interceptors.response.use(
  (res) => res,
  (error) => {
    const detail = error.response?.data?.detail || error.message
    return Promise.reject(new Error(detail))
  }
)

// ── Transcription ─────────────────────────────────────────────────────────────

export async function transcribeAudio(
  audioBlob: Blob,
  language = 'pt'
): Promise<TranscriptionResponse> {
  const form = new FormData()
  form.append('audio', audioBlob, 'recording.webm')
  form.append('language', language)

  const { data } = await apiClient.post<TranscriptionResponse>('/api/transcribe', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

// ── Translation ───────────────────────────────────────────────────────────────

export async function translateToLibras(text: string): Promise<LibrasTranslationResponse> {
  const { data } = await apiClient.post<LibrasTranslationResponse>('/api/translate-libras', {
    text,
    source_language: 'pt-BR',
  })
  return data
}

// ── Cultural Context (SSE) ────────────────────────────────────────────────────

export function streamCulturalContext(
  text: string,
  glosses: string[],
  onEvent: (event: CulturalSSEEvent) => void,
  onError?: (err: Error) => void
): () => void {
  const controller = new AbortController()

  fetch(`${API_URL}/api/cultural-context`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, glosses }),
    signal: controller.signal,
  })
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      if (!res.body) throw new Error('No response body')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const event = JSON.parse(line.slice(6)) as CulturalSSEEvent
              onEvent(event)
            } catch {
              // Skip malformed lines
            }
          }
        }
      }
    })
    .catch((err) => {
      if (err.name !== 'AbortError') {
        onError?.(err instanceof Error ? err : new Error(String(err)))
      }
    })

  return () => controller.abort()
}

// ── Health ────────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/api/health')
  return data
}
