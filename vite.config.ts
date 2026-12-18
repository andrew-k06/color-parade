import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Deployed to GitHub Pages at /color-parade/
const BASE = process.env.VITE_BASE ?? '/color-parade/'

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    VitePWA({
      // New SW waits until next cold launch; never reloads a coloring session (FR-PWA-04)
      registerType: 'prompt',
      includeAssets: ['icons/*.png', 'icons/*.svg'],
      manifest: {
        name: 'Color Parade',
        short_name: 'Color Parade',
        display: 'standalone',
        orientation: 'any',
        start_url: BASE,
        scope: BASE,
        background_color: '#FFFFFF',
        theme_color: '#FFFFFF',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: BASE + 'index.html',
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            // theme/collection index: pick up new content when online
            urlPattern: ({ url }) => url.pathname.endsWith('content/themes/index.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'content-index' },
          },
          {
            // theme assets: cache-first, fetched the first time a theme opens
            urlPattern: ({ url }) => url.pathname.includes('/content/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'theme-assets',
              expiration: { maxEntries: 2000 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
} as Parameters<typeof defineConfig>[0])
