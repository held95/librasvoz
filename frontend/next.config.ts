import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Allow Three.js + @react-three to work properly
  transpilePackages: ['three'],

  // Disable SSR for pages using WebGL
  experimental: {
    optimizePackageImports: ['lucide-react', 'framer-motion'],
  },

  // Rewrites for local dev (backend)
  async rewrites() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    return [
      {
        source: '/api/:path*',
        destination: `${apiUrl}/api/:path*`,
      },
    ]
  },
}

export default nextConfig
