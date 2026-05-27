'use client'
import dynamic from 'next/dynamic'
import { ChatContainer } from '@/components/chat/ChatContainer'
import { CulturalContextPanel } from '@/components/cultural/CulturalContextPanel'
import { Toast } from '@/components/ui/Toast'

// AvatarScene uses WebGL/Three.js — must be client-only (no SSR)
const AvatarScene = dynamic(
  () => import('@/components/avatar/AvatarScene').then((m) => m.AvatarScene),
  { ssr: false }
)

export default function HomePage() {
  return (
    <main className="h-full flex flex-col lg:flex-row overflow-hidden">
      {/* Left: WhatsApp-style chat */}
      <section
        className="flex flex-col w-full lg:w-[400px] lg:min-w-[360px] h-[60vh] lg:h-full border-r border-gray-200 dark:border-gray-700 relative"
        aria-label="Chat de voz"
      >
        <ChatContainer />
        <CulturalContextPanel />
      </section>

      {/* Right: 3D Avatar */}
      <section
        className="flex-1 h-[40vh] lg:h-full p-3"
        aria-label="Avatar 3D de Libras"
      >
        <AvatarScene />
      </section>

      <Toast />
    </main>
  )
}
