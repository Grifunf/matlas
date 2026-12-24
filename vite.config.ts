import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { readCollection } from './scripts/collection-preview.mjs'

const collection = fileURLToPath(new URL('./.artifacts/collection/people', import.meta.url))

export default defineConfig({
  plugins: [{
    name: 'collection-preview',
    apply: 'build',
    async generateBundle() {
      try {
        const rows = this.environment.config.mode === 'atlas-live' ? [] : await readCollection(collection)
        this.emitFile({ type: 'asset', fileName: 'collection-preview.json', source: JSON.stringify(rows) })
      } catch {
        this.warn('Collection cache could not be read. Using the checked-in collection snapshot.')
        this.emitFile({ type: 'asset', fileName: 'collection-preview.json', source: '[]' })
      }
    },
  }],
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

