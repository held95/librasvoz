export interface BoneRotation {
  [boneName: string]: [number, number, number] // [x, y, z] Euler angles
}

export interface PoseKeyframe {
  time_ms: number
  bones: BoneRotation
}

export interface AnimationClip {
  gloss: string
  display_name: string
  duration_ms: number
  keyframes: PoseKeyframe[]
  hand_shape?: string
  movement?: string
}

export type AnimatorState = 'idle' | 'loading' | 'playing' | 'transitioning'

export interface AnimatorStatus {
  state: AnimatorState
  currentGloss: string | null
  progress: number // 0-1
  queueLength: number
}
