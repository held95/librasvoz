import { GlossTag } from './GlossTag'
import type { LibrasTranslationResponse, TranscriptionResponse } from '@/types/api'

interface Props {
  transcription: TranscriptionResponse
  translation: LibrasTranslationResponse | null
}

export function TranscriptDisplay({ transcription, translation }: Props) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
        {transcription.text}
      </p>

      {translation && translation.glosses.length > 0 && (
        <div className="flex flex-wrap gap-1.5" aria-label="Glosses em Libras">
          {translation.glosses.map((gloss, i) => (
            <GlossTag
              key={`${gloss}-${i}`}
              gloss={gloss}
              isUnknown={translation.unknown_glosses.includes(gloss)}
              isFingerspell={translation.fingerspell_fallback.includes(gloss)}
            />
          ))}
        </div>
      )}

      <p className="text-xs text-gray-400">
        Confiança: {Math.round(transcription.confidence * 100)}% •{' '}
        {transcription.duration_seconds.toFixed(1)}s • via {transcription.provider}
        {translation && ` • ${translation.provider}`}
      </p>
    </div>
  )
}
