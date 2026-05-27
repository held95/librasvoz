'use client'
/**
 * Loads the humanoid GLTF model and extracts bone references.
 * The model is a Mixamo-compatible rig with mixamorigXxx bone names.
 *
 * Falls back to a procedural stick figure if GLTF fails to load.
 */
import { useEffect, useRef, useState } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { SignAnimator } from './SignAnimator'
import { useAvatarStore } from '@/store/avatarStore'

const AVATAR_PATH = '/models/avatar.glb'

export function AvatarModel() {
  const [bones, setBones] = useState<Map<string, THREE.Bone>>(new Map())
  const [gltfLoaded, setGltfLoaded] = useState(false)
  const groupRef = useRef<THREE.Group>(null)
  const speed = useAvatarStore((s) => s.speed)

  // Try loading GLTF
  let gltf: ReturnType<typeof useGLTF> | null = null
  try {
    gltf = useGLTF(AVATAR_PATH)
  } catch {
    // GLTF not available — use fallback
  }

  useEffect(() => {
    if (!gltf || !groupRef.current) return

    const boneMap = new Map<string, THREE.Bone>()
    gltf.scene.traverse((obj) => {
      if (obj instanceof THREE.Bone) {
        boneMap.set(obj.name, obj)
      }
    })
    setBones(boneMap)
    setGltfLoaded(true)
  }, [gltf])

  if (!gltfLoaded || !gltf) {
    return <FallbackAvatar bones={bones} speed={speed} />
  }

  return (
    <group ref={groupRef} position={[0, 0, 0]} castShadow>
      <primitive object={gltf.scene} />
      <SignAnimator bones={bones} speed={speed} />
    </group>
  )
}

// ─── Fallback: Procedural stick figure ────────────────────────────────────────
function FallbackAvatar({ bones, speed }: { bones: Map<string, THREE.Bone>; speed: number }) {
  return (
    <group position={[0, 0, 0]}>
      {/* Head */}
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color="#f5cba7" />
      </mesh>
      {/* Body */}
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.12, 0.14, 0.6, 16]} />
        <meshStandardMaterial color="#2980b9" />
      </mesh>
      {/* Left arm */}
      <mesh position={[-0.3, 1.2, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
        <meshStandardMaterial color="#2980b9" />
      </mesh>
      {/* Right arm */}
      <mesh position={[0.3, 1.2, 0]} rotation={[0, 0, Math.PI / 4]}>
        <cylinderGeometry args={[0.04, 0.04, 0.5, 8]} />
        <meshStandardMaterial color="#2980b9" />
      </mesh>
      {/* Legs */}
      <mesh position={[-0.1, 0.6, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.7, 8]} />
        <meshStandardMaterial color="#2c3e50" />
      </mesh>
      <mesh position={[0.1, 0.6, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.7, 8]} />
        <meshStandardMaterial color="#2c3e50" />
      </mesh>
      <SignAnimator bones={bones} speed={speed} />
    </group>
  )
}

// Preload for better performance
useGLTF.preload(AVATAR_PATH)
