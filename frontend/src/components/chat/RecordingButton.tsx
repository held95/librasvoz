'use client'
import { useCallback, useRef } from 'react'
import { Mic, MicOff, Square } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useAudioRecorder } from '@/hooks/useAudioRecorder'
import { useMessageProcessor } from '@/hooks/useMessageProcessor'
import { WaveformVisualizer } from '@/components/ui/WaveformVisualizer'
import { formatDuration } from '@/lib/audioUtils'

export function RecordingButton() {
  const { status, duration, audioLevel, startRecording, stopRecording, cancelRecording, error } =
    useAudioRecorder()
  const { processAudio } = useMessageProcessor()
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const isRecording = status === 'recording'
  const isProcessing = status === 'processing' || status === 'requesting'

  const handleMouseDown = useCallback(async () => {
    await startRecording()
  }, [startRecording])

  const handleMouseUp = useCallback(async () => {
    if (!isRecording) return
    const result = await stopRecording()
    if (result && result.duration >= 0.5) {
      await processAudio(result.blob, result.duration)
    }
  }, [isRecording, stopRecording, processAudio])

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault()
      handleMouseDown()
    },
    [handleMouseDown]
  )

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      e.preventDefault()
      handleMouseUp()
    },
    [handleMouseUp]
  )

  return (
    <div className="flex flex-col items-center gap-3 p-4 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700">
      {/* Waveform or hint */}
      <div className="h-10 flex items-center justify-center">
        {isRecording ? (
          <WaveformVisualizer audioLevel={audioLevel} isActive={isRecording} />
        ) : (
          <p className="text-xs text-gray-400">
            {error ?? 'Segure para gravar, solte para enviar'}
          </p>
        )}
      </div>

      <div className="flex items-center gap-4">
        {/* Cancel (only while recording) */}
        {isRecording && (
          <button
            onClick={cancelRecording}
            className="p-2 rounded-full text-gray-400 hover:text-red-500 transition-colors"
            aria-label="Cancelar gravação"
          >
            <Square className="w-5 h-5" />
          </button>
        )}

        {/* Main record button */}
        <button
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={isRecording ? handleMouseUp : undefined}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          disabled={isProcessing}
          aria-label={isRecording ? 'Solte para enviar' : 'Segure para gravar'}
          aria-pressed={isRecording}
          data-testid="record-button"
          className={cn(
            'relative w-16 h-16 rounded-full flex items-center justify-center',
            'shadow-lg transition-all duration-200 select-none',
            'focus:outline-none focus-visible:ring-4 focus-visible:ring-green-400',
            isRecording
              ? 'bg-red-500 scale-110 shadow-red-300'
              : isProcessing
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-green-500 hover:bg-green-600 active:scale-95'
          )}
        >
          {isProcessing ? (
            <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : isRecording ? (
            <>
              <Mic className="w-7 h-7 text-white" />
              <span className="absolute -top-1 -right-1 bg-white text-red-600 text-xs font-bold rounded-full px-1.5 py-0.5 min-w-[28px] text-center">
                {formatDuration(duration)}
              </span>
              {/* Pulse ring */}
              <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-40" />
            </>
          ) : (
            <Mic className="w-7 h-7 text-white" />
          )}
        </button>
      </div>

      <p className="text-xs text-gray-300 dark:text-gray-600">
        LibrasVoz 🤟
      </p>
    </div>
  )
}
