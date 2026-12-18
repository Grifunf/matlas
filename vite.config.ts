import { defineConfig } from 'vite'

export default defineConfig({
  envDir: false,
  envPrefix: [],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/maplibre-gl/')) return 'maplibre'
          if (id.includes('/node_modules/katex/')) return 'katex'
        },
      },
    },
  },
})

