import '@testing-library/jest-dom'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(() => {
  cleanup()
})

// Mock Three.js and WebGL (not available in jsdom)
vi.mock('three', () => ({
  WebGLRenderer: vi.fn(() => ({
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
  })),
  Scene: vi.fn(),
  PerspectiveCamera: vi.fn(),
  Quaternion: {
    slerp: vi.fn(),
  },
  Euler: vi.fn(),
}))

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children }: { children: React.ReactNode }) => children,
  useFrame: vi.fn(),
  useThree: vi.fn(() => ({ camera: {}, gl: {} })),
}))

vi.mock('@react-three/drei', () => ({
  OrbitControls: () => null,
  useGLTF: vi.fn(() => ({
    scene: { clone: vi.fn(() => ({ traverse: vi.fn() })) },
    animations: [],
  })),
  Environment: () => null,
  Html: ({ children }: { children: React.ReactNode }) => children,
}))

// Mock AudioContext
class MockAnalyserNode {
  fftSize = 256
  frequencyBinCount = 128
  getByteFrequencyData = vi.fn((arr: Uint8Array) => arr.fill(50))
}
class MockAudioContext {
  createMediaStreamSource = vi.fn(() => ({
    connect: vi.fn(),
  }))
  createAnalyser = vi.fn(() => new MockAnalyserNode())
}
global.AudioContext = MockAudioContext as any

// Mock requestAnimationFrame
global.requestAnimationFrame = vi.fn((cb) => { setTimeout(cb, 16); return 1 })
global.cancelAnimationFrame = vi.fn()

// Mock MediaRecorder — auto-fires onstop when stop() is called
class MockMediaRecorder {
  state = 'inactive'
  ondataavailable: ((e: any) => void) | null = null
  onstop: (() => void) | null = null
  start = vi.fn(() => { this.state = 'recording' })
  stop = vi.fn(() => {
    this.state = 'inactive'
    // Emit a data chunk before stopping
    this.ondataavailable?.({ data: new Blob(['audio'], { type: 'audio/webm' }) })
    setTimeout(() => this.onstop?.(), 0)
  })
  static isTypeSupported = vi.fn(() => true)
}

global.MediaRecorder = MockMediaRecorder as any

// Mock navigator.mediaDevices
Object.defineProperty(global.navigator, 'mediaDevices', {
  value: {
    getUserMedia: vi.fn(() => Promise.resolve({
      getTracks: () => [{ stop: vi.fn() }],
    })),
  },
  writable: true,
})
