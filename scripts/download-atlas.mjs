import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { build } from 'vite'
import { startAtlas } from './serve.mjs'

export async function launchAtlas({ directory = resolve('.artifacts/atlas-live'), collection, open = true } = {}) {
  await build({
    mode: 'atlas-live',
    build: { outDir: directory, emptyOutDir: true, reportCompressedSize: false },
    logLevel: 'warn',
  })
  const { server, url } = await startAtlas({ directory, collection })
  if (open) {
    const browser = process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
    const child = spawn(browser, [url], { stdio: 'ignore', windowsHide: true })
    child.on('error', () => console.log('Open the Atlas at ' + url))
    child.unref()
  }
  return server
}
