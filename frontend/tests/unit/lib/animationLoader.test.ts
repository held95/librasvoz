import { describe, it, expect, vi, beforeEach } from 'vitest'
import { loadAnimation, loadAnimations, clearCache } from '@/lib/animationLoader'

const VALID_CLIP = {
  gloss: 'OLA',
  display_name: 'Olá',
  duration_ms: 1200,
  keyframes: [
    { time_ms: 0, bones: { mixamorigRightShoulder: [0, 0, 0.1] } },
    { time_ms: 1200, bones: { mixamorigRightShoulder: [0, 0.15, 0.2] } },
  ],
}

describe('AnimationLoader', () => {
  beforeEach(() => {
    clearCache()
    vi.resetAllMocks()
  })

  it('loads and caches a valid animation', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => VALID_CLIP,
    } as Response)

    const clip = await loadAnimation('/animations/signs/OLA.json')
    expect(clip).not.toBeNull()
    expect(clip!.gloss).toBe('OLA')
    expect(clip!.duration_ms).toBe(1200)
    expect(clip!.keyframes).toHaveLength(2)

    // Second call should use cache (fetch not called again)
    await loadAnimation('/animations/signs/OLA.json')
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('returns null for 404', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: false,
      status: 404,
    } as Response)

    const clip = await loadAnimation('/animations/signs/UNKNOWN.json')
    expect(clip).toBeNull()
  })

  it('returns null for invalid JSON structure', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ not_a_valid_clip: true }),
    } as Response)

    const clip = await loadAnimation('/animations/signs/INVALID.json')
    expect(clip).toBeNull()
  })

  it('normalizes gloss to uppercase', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...VALID_CLIP, gloss: 'ola' }),
    } as Response)

    const clip = await loadAnimation('/path.json')
    expect(clip?.gloss).toBe('OLA')
  })

  it('loads multiple animations in parallel', async () => {
    global.fetch = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => VALID_CLIP } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ...VALID_CLIP, gloss: 'SIM' }) } as Response)

    const map = await loadAnimations(['/OLA.json', '/SIM.json'])
    expect(map.size).toBe(2)
  })
})
