'use client'
import { useEffect, useRef } from 'react'

interface Props {
  audioLevel: number // 0-1 live level
  isActive: boolean
  barCount?: number
  color?: string
}

export function WaveformVisualizer({
  audioLevel,
  isActive,
  barCount = 20,
  color = '#25D366',
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levelsRef = useRef<number[]>(Array(barCount).fill(0))

  useEffect(() => {
    if (!isActive) return

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Shift existing bars left and add new level
    levelsRef.current = [...levelsRef.current.slice(1), audioLevel]

    const draw = () => {
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)

      const barWidth = (width / barCount) * 0.7
      const gap = (width / barCount) * 0.3

      levelsRef.current.forEach((level, i) => {
        const barHeight = Math.max(4, level * height * 0.9)
        const x = i * (barWidth + gap)
        const y = (height - barHeight) / 2

        ctx.fillStyle = color
        ctx.globalAlpha = 0.4 + level * 0.6
        ctx.beginPath()
        ctx.roundRect(x, y, barWidth, barHeight, 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1
    }

    draw()
  }, [audioLevel, isActive, barCount, color])

  return (
    <canvas
      ref={canvasRef}
      width={140}
      height={40}
      className="rounded"
      aria-hidden="true"
    />
  )
}
