/**
 * Fetches and caches animation JSON files.
 * Cache persists for the session (Map in module scope).
 */
import type { AnimationClip } from '@/types/animation'

const _cache = new Map<string, AnimationClip>()

export async function loadAnimation(path: string): Promise<AnimationClip | null> {
  if (_cache.has(path)) {
    return _cache.get(path)!
  }

  try {
    const res = await fetch(path)
    if (!res.ok) {
      console.warn(`[AnimationLoader] Not found: ${path}`)
      return null
    }
    const data = await res.json()
    const clip = validateAndParse(data)
    if (clip) {
      _cache.set(path, clip)
    }
    return clip
  } catch (err) {
    console.error(`[AnimationLoader] Failed to load ${path}:`, err)
    return null
  }
}

export async function loadAnimations(paths: string[]): Promise<Map<string, AnimationClip>> {
  const results = await Promise.allSettled(paths.map((p) => loadAnimation(p)))
  const map = new Map<string, AnimationClip>()

  for (let i = 0; i < paths.length; i++) {
    const result = results[i]
    if (result.status === 'fulfilled' && result.value) {
      map.set(paths[i], result.value)
    }
  }
  return map
}

export function clearCache(): void {
  _cache.clear()
}

function validateAndParse(data: unknown): AnimationClip | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>

  if (typeof d.gloss !== 'string') return null
  if (typeof d.duration_ms !== 'number') return null
  if (!Array.isArray(d.keyframes)) return null

  return {
    gloss: String(d.gloss).toUpperCase(),
    display_name: String(d.display_name || d.gloss),
    duration_ms: Number(d.duration_ms),
    keyframes: d.keyframes.map((kf: unknown) => {
      const k = kf as Record<string, unknown>
      return {
        time_ms: Number(k.time_ms ?? 0),
        bones: (k.bones as Record<string, [number, number, number]>) ?? {},
      }
    }),
    hand_shape: String(d.hand_shape ?? ''),
    movement: String(d.movement ?? ''),
  }
}
