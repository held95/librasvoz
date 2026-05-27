'use client'
import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { AvatarControls } from './AvatarControls'
import { AvatarModel } from './AvatarModel'
import { useAvatarStore } from '@/store/avatarStore'
import { LoadingSpinner } from '@/components/ui/LoadingSpinner'

export function AvatarScene() {
  const { animatorState, currentGloss, speed, setSpeed } = useAvatarStore()

  return (
    <div className="relative w-full h-full bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 rounded-xl overflow-hidden">
      {/* Status overlay */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        {animatorState === 'loading' && (
          <div className="flex items-center gap-2 bg-white/80 dark:bg-black/60 rounded-full px-3 py-1 text-xs">
            <LoadingSpinner size="sm" />
            <span>Carregando sinais…</span>
          </div>
        )}
        {animatorState === 'playing' && currentGloss && (
          <div className="bg-green-500 text-white rounded-full px-3 py-1 text-xs font-mono font-bold">
            🤟 {currentGloss}
          </div>
        )}
      </div>

      {/* Speed controls */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2 bg-white/80 dark:bg-black/60 rounded-full px-3 py-1">
        <span className="text-xs text-gray-500">Velocidade:</span>
        {[0.5, 1.0, 1.5].map((s) => (
          <button
            key={s}
            onClick={() => setSpeed(s)}
            className={`text-xs px-1.5 py-0.5 rounded transition-colors ${
              speed === s ? 'bg-green-500 text-white' : 'text-gray-500 hover:text-green-500'
            }`}
            aria-pressed={speed === s}
            aria-label={`Velocidade ${s}x`}
          >
            {s}x
          </button>
        ))}
      </div>

      <Canvas
        shadows
        camera={{ position: [0, 1.4, 2.8], fov: 45 }}
        data-testid="avatar-canvas"
        aria-label="Avatar 3D de Libras"
      >
        <Suspense
          fallback={
            <Html center>
              <div className="flex flex-col items-center gap-2 text-sm text-gray-500">
                <LoadingSpinner />
                <span>Carregando avatar…</span>
              </div>
            </Html>
          }
        >
          <AvatarControls />
          <AvatarModel />
        </Suspense>
      </Canvas>

      {/* Idle state message */}
      {animatorState === 'idle' && (
        <div className="absolute inset-0 flex items-end justify-center pb-16 pointer-events-none">
          <p className="text-xs text-gray-400 bg-white/60 rounded-full px-4 py-1.5">
            Grave um áudio para ver os sinais
          </p>
        </div>
      )}
    </div>
  )
}
