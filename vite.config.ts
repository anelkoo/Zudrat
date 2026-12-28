import { svelte } from '@sveltejs/vite-plugin-svelte'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // relative, so the same build works under /Zudrat/ on Pages and inside Tauri
  base: './',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'] },
      manifest: {
        name: 'Zudrat',
        short_name: 'Zudrat',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#2b1a10',
        theme_color: '#2b1a10',
        icons: [
          { src: 'icon-256.png', sizes: '256x256', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  server: { port: 5173, strictPort: true, watch: { ignored: ['**/src-tauri/**'] } },
  // the simulated games take a few seconds, much longer on a busy CI machine
  test: { include: ['src/**/*.test.ts'], testTimeout: 60_000 },
})
