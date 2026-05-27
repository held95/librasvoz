'use client'
import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { OrbitControls, Environment } from '@react-three/drei'
import * as THREE from 'three'

export function AvatarControls() {
  const { camera } = useThree()

  useEffect(() => {
    camera.position.set(0, 1.4, 2.8)
    camera.lookAt(0, 1.0, 0)
  }, [camera])

  return (
    <>
      {/* Warm ambient light */}
      <ambientLight intensity={0.6} color="#fff5e4" />
      {/* Key light */}
      <directionalLight
        position={[2, 4, 3]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      {/* Fill light */}
      <directionalLight position={[-2, 2, -1]} intensity={0.4} color="#c8d8ff" />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <shadowMaterial opacity={0.15} />
      </mesh>

      <OrbitControls
        enablePan={false}
        minDistance={1.5}
        maxDistance={5}
        minPolarAngle={Math.PI / 4}
        maxPolarAngle={Math.PI / 1.8}
        target={new THREE.Vector3(0, 1.0, 0)}
        enableDamping
        dampingFactor={0.08}
      />
    </>
  )
}
