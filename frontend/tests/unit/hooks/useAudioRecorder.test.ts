import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useAudioRecorder } from '@/hooks/useAudioRecorder'

describe('useAudioRecorder', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts in idle state', () => {
    const { result } = renderHook(() => useAudioRecorder())
    expect(result.current.status).toBe('idle')
    expect(result.current.duration).toBe(0)
    expect(result.current.error).toBeNull()
  })

  it('transitions to requesting when startRecording is called', async () => {
    const { result } = renderHook(() => useAudioRecorder())

    await act(async () => {
      await result.current.startRecording()
    })

    expect(result.current.status).toBe('recording')
  })

  it('sets error when microphone is denied', async () => {
    navigator.mediaDevices.getUserMedia = vi.fn().mockRejectedValueOnce(
      new DOMException('Permission denied', 'NotAllowedError')
    )

    const { result } = renderHook(() => useAudioRecorder())

    await act(async () => {
      await result.current.startRecording()
    })

    expect(result.current.status).toBe('error')
    expect(result.current.error).toContain('Microfone não disponível')
  })

  it('returns blob when stopRecording is called', async () => {
    const { result } = renderHook(() => useAudioRecorder())

    await act(async () => {
      await result.current.startRecording()
    })

    let stopResult: Awaited<ReturnType<typeof result.current.stopRecording>> = null
    await act(async () => {
      stopResult = await result.current.stopRecording()
    })

    expect(stopResult).not.toBeNull()
    expect((stopResult as any)?.blob).toBeInstanceOf(Blob)
  })

  it('returns to idle after cancelRecording', async () => {
    const { result } = renderHook(() => useAudioRecorder())

    await act(async () => {
      await result.current.startRecording()
    })

    act(() => {
      result.current.cancelRecording()
    })

    expect(result.current.status).toBe('idle')
  })
})
