import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RecordingButton } from '@/components/chat/RecordingButton'

// Mock hooks
vi.mock('@/hooks/useAudioRecorder', () => ({
  useAudioRecorder: () => ({
    status: 'idle',
    duration: 0,
    audioLevel: 0,
    startRecording: vi.fn().mockResolvedValue(undefined),
    stopRecording: vi.fn().mockResolvedValue({ blob: new Blob(), duration: 2.0 }),
    cancelRecording: vi.fn(),
    error: null,
  }),
}))

vi.mock('@/hooks/useMessageProcessor', () => ({
  useMessageProcessor: () => ({
    processAudio: vi.fn().mockResolvedValue(undefined),
  }),
}))

describe('RecordingButton', () => {
  it('renders the record button', () => {
    render(<RecordingButton />)
    const btn = screen.getByTestId('record-button')
    expect(btn).toBeInTheDocument()
  })

  it('has accessible aria-label', () => {
    render(<RecordingButton />)
    const btn = screen.getByRole('button', { name: /segure para gravar/i })
    expect(btn).toBeInTheDocument()
  })

  it('button is present and clickable', () => {
    render(<RecordingButton />)
    const btn = screen.getByTestId('record-button')
    expect(btn).toBeInTheDocument()
    expect(btn).not.toBeDisabled()
    fireEvent.mouseDown(btn)
  })

  it('shows hint text when idle', () => {
    render(<RecordingButton />)
    expect(screen.getByText(/segure para gravar/i)).toBeInTheDocument()
  })
})
