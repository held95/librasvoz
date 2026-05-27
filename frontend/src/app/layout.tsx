import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import { QueryProvider } from '@/components/providers/QueryProvider'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'LibrasVoz — Áudio para Libras',
  description:
    'Grave um áudio e um avatar 3D traduz para Língua Brasileira de Sinais (Libras) com contexto cultural.',
  keywords: ['Libras', 'língua de sinais', 'acessibilidade', 'surdos', 'tradução', 'avatar 3D'],
  openGraph: {
    title: 'LibrasVoz',
    description: 'Áudio → Transcrição → Libras → Avatar 3D',
    type: 'website',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#075E54',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className={`${inter.className} antialiased h-full`}>
        <QueryProvider>{children}</QueryProvider>
      </body>
    </html>
  )
}
