import { create } from 'zustand'
import { subscribeWithSelector } from 'zustand/middleware'
import type { AnimatorState } from '@/types/animation'

interface AvatarStore {
  glossQueue: string[]
  currentGloss: string | null
  animatorState: AnimatorState
  speed: number // 0.5 - 2.0
  isVisible: boolean

  setGlossQueue: (glosses: string[]) => void
  setCurrentGloss: (gloss: string | null) => void
  setAnimatorState: (state: AnimatorState) => void
  setSpeed: (speed: number) => void
  setVisible: (visible: boolean) => void
  resetAvatar: () => void
}

export const useAvatarStore = create<AvatarStore>()(
  subscribeWithSelector((set) => ({
    glossQueue: [],
    currentGloss: null,
    animatorState: 'idle',
    speed: 1.0,
    isVisible: false,

    setGlossQueue: (glosses) =>
      set({ glossQueue: glosses, animatorState: glosses.length > 0 ? 'loading' : 'idle' }),

    setCurrentGloss: (gloss) => set({ currentGloss: gloss }),

    setAnimatorState: (state) => set({ animatorState: state }),

    setSpeed: (speed) => set({ speed: Math.max(0.5, Math.min(2.0, speed)) }),

    setVisible: (visible) => set({ isVisible: visible }),

    resetAvatar: () =>
      set({ glossQueue: [], currentGloss: null, animatorState: 'idle', isVisible: false }),
  }))
)
