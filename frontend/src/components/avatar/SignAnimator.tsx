'use client'
/**
 * SignAnimator drives avatar bone rotations to animate Libras signs.
 *
 * State machine:
 *   IDLE → LOADING → PLAYING → TRANSITIONING → PLAYING → IDLE
 *
 * Each sign is a JSON animation clip with keyframes (bone name → Euler angles).
 * Transitions: 150ms linear blend to neutral pose between signs.
 *
 * Uses Zustand subscribeWithSelector to react to gloss queue changes
 * without triggering React re-renders (critical for 60fps perf).
 */
import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAvatarStore } from '@/store/avatarStore'
import { getAnimationPaths } from '@/lib/glossMapper'
import { loadAnimations } from '@/lib/animationLoader'
import type { AnimationClip, PoseKeyframe } from '@/types/animation'

const TRANSITION_MS = 150

interface Props {
  bones: Map<string, THREE.Bone>
  speed: number
}

export function SignAnimator({ bones, speed }: Props) {
  const clipsRef = useRef<AnimationClip[]>([])
  const clipIndexRef = useRef(0)
  const elapsedRef = useRef(0)
  const stateRef = useRef<'idle' | 'loading' | 'playing' | 'transitioning'>('idle')
  const transitionStartRef = useRef<Map<string, THREE.Euler>>(new Map())

  const { setAnimatorState, setCurrentGloss, setVisible } = useAvatarStore.getState()

  // Subscribe to gloss queue changes (no re-render)
  useEffect(() => {
    const unsub = useAvatarStore.subscribe(
      (s) => s.glossQueue,
      async (glosses) => {
        if (glosses.length === 0) {
          stateRef.current = 'idle'
          setAnimatorState('idle')
          setCurrentGloss(null)
          return
        }

        stateRef.current = 'loading'
        setAnimatorState('loading')
        clipIndexRef.current = 0
        elapsedRef.current = 0

        const paths = getAnimationPaths(glosses)
        const clipMap = await loadAnimations(paths)
        clipsRef.current = Array.from(clipMap.values())

        if (clipsRef.current.length > 0) {
          stateRef.current = 'playing'
          setAnimatorState('playing')
        } else {
          stateRef.current = 'idle'
          setAnimatorState('idle')
        }
      }
    )
    return unsub
  }, [setAnimatorState, setCurrentGloss])

  useFrame((_, delta) => {
    if (stateRef.current === 'idle' || stateRef.current === 'loading') return
    if (bones.size === 0) return

    const effectiveDelta = delta * 1000 * speed // ms elapsed this frame
    elapsedRef.current += effectiveDelta

    if (stateRef.current === 'playing') {
      const clip = clipsRef.current[clipIndexRef.current]
      if (!clip) {
        stateRef.current = 'idle'
        setAnimatorState('idle')
        setCurrentGloss(null)
        return
      }

      setCurrentGloss(clip.gloss)
      _applyKeyframe(bones, clip, elapsedRef.current)

      // Check if clip is done
      if (elapsedRef.current >= clip.duration_ms) {
        // Capture current bone positions for smooth transition
        transitionStartRef.current = _captureCurrentPose(bones)
        elapsedRef.current = 0
        stateRef.current = 'transitioning'
        setAnimatorState('transitioning')
      }
    } else if (stateRef.current === 'transitioning') {
      const progress = Math.min(elapsedRef.current / TRANSITION_MS, 1)
      _blendToNeutral(bones, transitionStartRef.current, progress)

      if (progress >= 1) {
        clipIndexRef.current++
        elapsedRef.current = 0

        if (clipIndexRef.current < clipsRef.current.length) {
          stateRef.current = 'playing'
          setAnimatorState('playing')
        } else {
          // All signs done
          stateRef.current = 'idle'
          setAnimatorState('idle')
          setCurrentGloss(null)
          useAvatarStore.setState({ glossQueue: [] })
        }
      }
    }
  })

  return null
}

// ─── Animation helpers ────────────────────────────────────────────────────────

function _applyKeyframe(bones: Map<string, THREE.Bone>, clip: AnimationClip, elapsedMs: number) {
  const { keyframes } = clip
  if (keyframes.length === 0) return

  // Find surrounding keyframes
  let prev = keyframes[0]
  let next = keyframes[keyframes.length - 1]
  for (let i = 0; i < keyframes.length - 1; i++) {
    if (elapsedMs >= keyframes[i].time_ms && elapsedMs <= keyframes[i + 1].time_ms) {
      prev = keyframes[i]
      next = keyframes[i + 1]
      break
    }
  }

  const span = next.time_ms - prev.time_ms
  const t = span > 0 ? (elapsedMs - prev.time_ms) / span : 1

  // Interpolate each bone
  for (const [boneName, prevAngles] of Object.entries(prev.bones)) {
    const nextAngles = next.bones[boneName]
    if (!nextAngles) continue

    const bone = bones.get(boneName)
    if (!bone) continue

    bone.rotation.x = THREE.MathUtils.lerp(prevAngles[0], nextAngles[0], t)
    bone.rotation.y = THREE.MathUtils.lerp(prevAngles[1], nextAngles[1], t)
    bone.rotation.z = THREE.MathUtils.lerp(prevAngles[2], nextAngles[2], t)
  }
}

function _captureCurrentPose(bones: Map<string, THREE.Bone>): Map<string, THREE.Euler> {
  const snapshot = new Map<string, THREE.Euler>()
  for (const [name, bone] of bones) {
    snapshot.set(name, bone.rotation.clone())
  }
  return snapshot
}

function _blendToNeutral(
  bones: Map<string, THREE.Bone>,
  startPose: Map<string, THREE.Euler>,
  t: number
) {
  for (const [boneName, startRot] of startPose) {
    const bone = bones.get(boneName)
    if (!bone) continue
    bone.rotation.x = THREE.MathUtils.lerp(startRot.x, 0, t)
    bone.rotation.y = THREE.MathUtils.lerp(startRot.y, 0, t)
    bone.rotation.z = THREE.MathUtils.lerp(startRot.z, 0, t)
  }
}
