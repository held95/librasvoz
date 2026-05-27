'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { getMimeType } from '@/lib/audioUtils'

export type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'processing' | 'error'

interface UseAudioRecorderReturn {
  status: RecorderStatus
  duration: number
  audioLevel: number // 0-1 for waveform
  startRecording: () => Promise<void>
  stopRecording: () => Promise<{ blob: Blob; duration: number } | null>
  cancelRecording: () => void
  error: string | null
}

export function useAudioRecorder(): UseAudioRecorderReturn {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [duration, setDuration] = useState(0)
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<BlobPart[]>([])
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const animFrameRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)

  const cleanup = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current)
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    mediaRecorderRef.current = null
    analyserRef.current = null
    chunksRef.current = []
    setAudioLevel(0)
    setDuration(0)
  }, [])

  const startRecording = useCallback(async () => {
    setError(null)
    setStatus('requesting')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      streamRef.current = stream

      // Setup Web Audio for level visualization
      const audioCtx = new AudioContext()
      const source = audioCtx.createMediaStreamSource(stream)
      const analyser = audioCtx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      analyserRef.current = analyser

      const mimeType = getMimeType()
      const recorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = recorder
      chunksRef.current = []

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }

      recorder.start(250) // Collect in 250ms chunks
      startTimeRef.current = Date.now()
      setStatus('recording')

      // Timer
      intervalRef.current = setInterval(() => {
        setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 1000)

      // Audio level animation loop
      const dataArray = new Uint8Array(analyser.frequencyBinCount)
      const updateLevel = () => {
        analyser.getByteFrequencyData(dataArray)
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length
        setAudioLevel(avg / 255)
        animFrameRef.current = requestAnimationFrame(updateLevel)
      }
      updateLevel()
    } catch (err) {
      setStatus('error')
      setError('Microfone não disponível. Verifique as permissões do navegador.')
      cleanup()
    }
  }, [cleanup])

  const stopRecording = useCallback(async (): Promise<{ blob: Blob; duration: number } | null> => {
    const recorder = mediaRecorderRef.current
    if (!recorder || recorder.state === 'inactive') return null

    setStatus('processing')
    const recordedDuration = (Date.now() - startTimeRef.current) / 1000

    return new Promise((resolve) => {
      recorder.onstop = () => {
        const mimeType = getMimeType()
        const blob = new Blob(chunksRef.current, { type: mimeType })
        cleanup()
        setStatus('idle')
        resolve({ blob, duration: recordedDuration })
      }
      recorder.stop()
    })
  }, [cleanup])

  const cancelRecording = useCallback(() => {
    mediaRecorderRef.current?.stop()
    cleanup()
    setStatus('idle')
  }, [cleanup])

  useEffect(() => {
    return cleanup
  }, [cleanup])

  return { status, duration, audioLevel, startRecording, stopRecording, cancelRecording, error }
}
