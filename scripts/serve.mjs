import { createReadStream, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { once } from 'node:events'
import { readCollection, readCollectionImage } from './collection-preview.mjs'

const headers = {
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
}
const contentTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.geojson': 'application/geo+json', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
}

function respond(request, response, status, message, extra = {}) {
  response.writeHead(status, { ...headers, 'Content-Type': 'text/plain; charset=utf-8', ...extra })
  response.end(request.method === 'HEAD' ? undefined : message)
}

export async function startAtlas({
  directory = fileURLToPath(new URL('../dist', import.meta.url)),
  collection = fileURLToPath(new URL('../.artifacts/collection/people', import.meta.url)),
  host = '127.0.0.1', port = 0,
} = {}) {
  directory = resolve(directory)
  if (!statSync(resolve(directory, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Atlas build is missing. Run npm run build before starting the server.')
  }

  let previewPromise
  let previewExpires = 0
  const server = createServer(async (request, response) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      respond(request, response, 405, 'Method not allowed', { Allow: 'GET, HEAD' })
      return
    }

    let pathname
    try {
      pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    } catch {
      respond(request, response, 400, 'Invalid URL')
      return
    }
    if (pathname === '/healthz') {
      respond(request, response, 200, 'ok')
      return
    }
    const local = ['127.0.0.1', 'localhost', '::1'].includes(host) &&
        ['127.0.0.1', '::1'].includes(request.socket.remoteAddress) &&
        /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(request.headers.host ?? '')
    const image = /^\/collection-images\/(Q[1-9]\d*)\/([1-9]\d*)$/.exec(pathname)
    if (local && image) {
      const result = await readCollectionImage(collection, image[1], image[2]).catch(() => undefined)
      if (!result) return respond(request, response, 404, 'Not found')
      return respond(request, response, 200, result.bytes, {
        'Content-Type': result.mime, 'Cache-Control': 'no-store', 'Content-Length': result.bytes.length,
      })
    }
    const livePreview = local && pathname === '/collection-preview.json'
    if (livePreview) {
      if (Date.now() >= previewExpires) {
        previewExpires = Date.now() + 5000
        previewPromise = readCollection(collection, { localImages: true })
          .then(rows => rows.length ? JSON.stringify(rows) : undefined)
          .catch(error => {
            console.warn('Using built collection preview:', error.message)
            return undefined
          })
      }
      const body = await previewPromise
      if (body) {
        respond(request, response, 200, body, {
          'Content-Type': contentTypes['.json'], 'Cache-Control': 'no-store',
        })
        return
      }
    }
    if (pathname.includes('\\') || pathname.includes('\0') || pathname.split('/').some(part => part.startsWith('.'))) {
      respond(request, response, 404, 'Not found')
      return
    }

    const file = resolve(directory, pathname === '/' ? 'index.html' : '.' + pathname)
    if (!file.startsWith(directory + sep)) {
      respond(request, response, 404, 'Not found')
      return
    }
    const stat = statSync(file, { throwIfNoEntry: false })
    const contentType = contentTypes[extname(file)]
    if (!stat?.isFile() || !contentType) {
      respond(request, response, 404, 'Not found')
      return
    }

    const cache = livePreview ? 'no-store' : pathname.startsWith('/assets/') && !pathname.endsWith('.html')
      ? 'public, max-age=31536000, immutable' : 'no-cache'
    response.writeHead(200, {
      ...headers, 'Content-Type': contentType, 'Content-Length': stat.size, 'Cache-Control': cache,
    })
    if (request.method === 'HEAD') response.end()
    else createReadStream(file).on('error', () => response.destroy()).pipe(response)
  })
  server.listen(port, host)
  await once(server, 'listening')
  const displayHost = host.includes(':') ? '[' + host + ']' : host
  const url = 'http://' + displayHost + ':' + server.address().port
  console.log('Matlas is available at ' + url)
  return { server, url }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await startAtlas({
    host: process.env.ATLAS_HOST ?? '127.0.0.1',
    port: Number(process.env.ATLAS_PORT ?? process.env.PORT ?? 4173),
  })
}
