'use client'
import { cn } from '@/lib/cn'
import { useAvatarStore } from '@/store/avatarStore'

interface Props {
  gloss: string
  isUnknown?: boolean
  isFingerspell?: boolean
}

export function GlossTag({ gloss, isUnknown, isFingerspell }: Props) {
  const { setGlossQueue, setVisible } = useAvatarStore()

  const handleClick = () => {
    setGlossQueue([gloss])
    setVisible(true)
  }

  return (
    <button
      onClick={handleClick}
      title={`Clique para ver o sinal de "${gloss}"`}
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium',
        'transition-all hover:scale-105 active:scale-95 cursor-pointer',
        'border',
        isUnknown
          ? 'bg-orange-100 text-orange-700 border-orange-300 dark:bg-orange-900/30 dark:text-orange-300'
          : isFingerspell
          ? 'bg-purple-100 text-purple-700 border-purple-300 dark:bg-purple-900/30 dark:text-purple-300'
          : 'bg-green-100 text-green-700 border-green-300 dark:bg-green-900/30 dark:text-green-300'
      )}
      aria-label={`Ver sinal de Libras para ${gloss}`}
    >
      🤟 {gloss}
    </button>
  )
}
