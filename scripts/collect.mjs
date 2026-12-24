import { mkdir, readdir } from 'node:fs/promises'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { parseArgs } from 'node:util'
import { setTimeout as sleep } from 'node:timers/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { advance, optional, save } from './world-index.mjs'
import { requestJson } from './import-wikidata.mjs'
import { atlasClassifier, progress } from './collector-progress.mjs'

const contact = process.env.MATLAS_WIKIMEDIA_CONTACT || 'https://github.com/Grifunf/matlas'
const day = 86400000
const clean = value => value.normalize('NFC').replace(/[\p{Cc}\s]+/gu, ' ').trim()

async function photo(source, fetcher) {
  const url = new URL(source)
  if (!['https://upload.wikimedia.org', 'https://thumb.wikimedia.org'].includes(url.origin) ||
      !url.pathname.startsWith('/wikipedia/commons/')) {
    throw new Error('Unexpected image host or collection')
  }
  const response = await fetcher(url, {
    headers: { 'User-Agent': 'Matlas/0.1 (' + contact + ')' },
    signal: AbortSignal.timeout(30000), redirect: 'error',
  })
  if (!response.ok) throw new Error('Image HTTP ' + response.status)
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > 5000000) throw new Error('Oversized thumbnail')
    chunks.push(chunk)
  }
  const bytes = Buffer.concat(chunks)
  const mime = response.headers.get('content-type')?.split(';')[0]
  const jpeg = mime === 'image/jpeg' && bytes.subarray(0, 3).toString('hex') === 'ffd8ff' &&
    bytes.subarray(-2).toString('hex') === 'ffd9'
  const png = mime === 'image/png' && bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
    bytes.subarray(-12).toString('hex') === '0000000049454e44ae426082'
  if (!jpeg && !png) throw new Error('Unsupported or incomplete thumbnail')
  return { source, mime, base64: bytes.toString('base64') }
}

function referencedYear(statements = []) {
  const active = statements.filter(claim => claim.rank !== 'deprecated')
  if (!active.length) return undefined
  const years = active.map(claim => {
    const value = claim.value
    const match = typeof value?.time === 'string' && /^([+-]\d{4,16})-/.exec(value.time)
    if (claim.type !== 'value' || !match || ![9, 10, 11].includes(value.precision) ||
        value.before !== 0 || value.after !== 0 || Object.keys(claim.qualifiers ?? {}).length ||
        !/^https?:\/\/www\.wikidata\.org\/entity\/Q(?:1985727|1985786)$/.test(value.calendarmodel)) return undefined
    return Number(match[1]) || undefined
  })
  if (years.some(year => year === undefined || year !== years[0])) return undefined
  if (!active.some(claim => claim.references?.some(ref => ref.snaks?.P248?.length || ref.snaks?.P854?.length))) return undefined
  return years[0]
}

export function referencedLifespan(item) {
  const start = referencedYear(item.statements?.birthDate)
  const end = referencedYear(item.statements?.deathDate)
  if (start !== undefined && end !== undefined && start <= end && start >= -3200 && end <= 2025) {
    return { start, end, revision: item.provenance.revision }
  }
}

export async function collectPerson(item, root, fetcher) {
  const { id, title, aliases, provenance } = item
  if (!/^Q[1-9]\d*$/.test(id) || !Number.isSafeInteger(provenance.revision)) throw new Error('Invalid candidate')
  const names = [...new Set([title, ...aliases].map(clean).filter(Boolean))]
  if (!names.length || names.some(n => /[<>\uFFFD]/.test(n))) throw new Error('Invalid name')
  const record = { id, names, revision: provenance.revision, fetchedAt: new Date().toISOString() }
  const article = provenance.wikipediaTitle
  if (article) {
    if (/[|\p{Cc}]/u.test(article)) throw new Error('Invalid title')
    const data = await requestJson('https://en.wikipedia.org/w/api.php', {
      action: 'query', titles: article, redirects: '1', formatversion: '2',
      prop: 'extracts|pageimages|pageprops|info', explaintext: '1', piprop: 'thumbnail|name',
      pithumbsize: '500', pilicense: 'free',
    }, contact, fetcher)
    const page = data.query?.pages?.[0]
    if (!page) throw new Error('Missing page response')
    if (page.missing || page.ns !== 0 || page.pageprops?.wikibase_item !== id ||
        Object.hasOwn(page.pageprops, 'disambiguation')) {
      record.review = 'Missing or ambiguous article identity'
    } else {
      if (!Number.isSafeInteger(page.lastrevid) || typeof page.extract !== 'string') throw new Error('Invalid extract')
      record.article = 'https://en.wikipedia.org/wiki/Special:PermanentLink/' + page.lastrevid
      record.biography = page.extract.split('\n').map(clean).filter(Boolean).join('\n')
      const lifespan = item.lifespan ?? referencedLifespan(item)
      if (lifespan) record.lifespan = lifespan
      if (!record.biography || record.biography.includes('\uFFFD')) throw new Error('Invalid biography')
      if (page.thumbnail) {
        record.file = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(page.pageimage)
        try { record.photo = await photo(page.thumbnail.source, fetcher) }
        catch (error) {
          if ((await optional(root + '/' + id + '.json'))?.photo) throw error
          record.imageError = error.message
        }
      }
    }
  } else record.review = 'No English article'
  await save(root + '/' + id + '.json', record)
  return record
}

async function batches(directory, queue, changed) {
  const files = changed ?? await readdir(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error
    return []
  })
  for (const file of files.sort()) {
    if (!/^(archive|occupation)-\d+\.json$/.test(file)) continue
    for (const item of (await optional(directory + '/' + file)).candidates) {
      const has = (key, value) => item.statements[key]?.some(c =>
        c.type === 'value' && c.rank !== 'deprecated' && (value ? c.value.id === value : c.value))
      if (!has('instanceOf', 'Q5') || !(has('occupation', 'Q170790') || has('macTutor'))) continue
      if ((queue.get(item.id)?.provenance.revision ?? -1) < item.provenance.revision) {
        const { id, title, aliases, provenance } = item
        queue.set(id, { id, title, aliases, provenance, lifespan: referencedLifespan(item) })
      }
    }
  }
}

export async function run(root, options, fetcher = fetch) {
  const people = root + '/people'
  const discovery = root + '/search'
  await mkdir(people, { recursive: true })
  const queue = new Map()
  await batches(options.seed ?? '.artifacts/world', queue)
  await batches(discovery, queue)
  const completeIndex = new Set(options['production-first']
    ? (await optional('src/source-index.json', [])).filter(row => row.q && row.slug &&
      /^\d{1,4}(?: BC)? - \d{1,4}(?: BC)?$/.test(row.dates)).map(row => row.q)
    : [])
  const priority = item => Number(Boolean(item.provenance.wikipediaTitle && (item.lifespan || completeIndex.has(item.id))))
  const saved = new Map()
  const classify = await atlasClassifier()
  const display = progress(options.verbose)
  let ready = 0
  for (const file of await readdir(people)) {
    if (!/^Q[1-9]\d*\.json$/.test(file)) continue
    const record = await optional(people + '/' + file)
    if (file !== record.id + '.json' || !Number.isFinite(Date.parse(record.fetchedAt))) throw new Error('Invalid ' + file)
    remember(record)
  }
  function remember(record) {
    const status = classify(record)
    const previous = saved.get(record.id)
    if (previous && previous.status !== 'review') ready--
    if (status !== 'review') ready++
    saved.set(record.id, { time: Date.parse(record.fetchedAt), biography: !!record.biography,
      photo: !!record.photo, retry: !!record.imageError, status })
    return status
  }
  let attempted = 0, failures = 0, last = 0
  async function polite(url, init) {
    await sleep(Math.max(0, last + 1500 - Date.now()))
    last = Date.now()
    const response = await fetcher(url, init)
    const wait = response.headers.get('retry-after')
    if (wait) last = Math.max(last, (Number(wait) ? Date.now() + Number(wait) * 1000 : Date.parse(wait)) || last)
    return response
  }
  const retryAt = new Map()
  const due = id => {
    if (retryAt.get(id) > Date.now()) return false
    const old = saved.get(id)
    return !old || Date.now() - old.time >= (old.retry ? 3600000 : 30 * day)
  }
  function report() {
    const rows = [...saved.values()]
    const reviewed = rows.filter(row => row.status === 'reviewed').length
    display.report({ at: new Date(), candidates: queue.size, saved: rows.length,
      atlasReady: ready, automatic: ready - reviewed, reviewed, needsReview: rows.length - ready,
      pending: [...queue.keys()].filter(due).length, biographies: rows.filter(r => r.biography).length,
      photos: rows.filter(r => r.photo).length, imageRetries: rows.filter(r => r.retry).length, attempted, failures })
  }
  report()
  if (options.status) return
  const cursors = ['archive', 'occupation'].map(name => discovery + '/' + name + '.json')
  let discovered = false
  for (;;) {
    let count = 0
    const candidates = options['production-first']
      ? [...queue].sort((a, b) => priority(b[1]) - priority(a[1]))
      : queue
    for (const [id, item] of candidates) {
      if (!due(id)) continue
      attempted++
      count++
      try {
        const record = await collectPerson(item, people, polite)
        const status = remember(record)
        if (record.imageError) {
          display.finish()
          console.error(id, record.imageError)
        }
        display.person(record, status, ready, saved.size)
      } catch (error) {
        display.finish()
        failures++
        retryAt.set(id, Date.now() + 3600000)
        console.error(id, error.message)
        await sleep(10000)
      }
      if (attempted % 10 === 0) report()
      if (attempted === options.limit) {
        if (attempted % 10 !== 0) report()
        return
      }
      if (count === 50) break
    }
    if (options.limit && count === 0 && (discovered || !options.discover)) {
      report()
      return
    }
    discovered = true
    display.finish()
    try {
      const states = await Promise.all(cursors.map(path => optional(path)))
      if (states.every(state => state?.offset === null)) {
        const finished = await optional(root + '/finished.json')
        if (!finished) await save(root + '/finished.json', Date.now())
        else if (Date.now() - finished >= day) {
          for (const path of cursors) await save(path, { offset: 0 })
          await save(root + '/finished.json', 0)
        }
      } else {
        const changed = states.flatMap((state, i) => state?.offset === null ? [] :
          [(i ? 'occupation-' : 'archive-') + (state?.offset ?? 0) + '.json'])
        try { await advance(1, polite, discovery) }
        finally {
          const files = new Set(await readdir(discovery))
          await batches(discovery, queue, changed.filter(file => files.has(file)))
        }
      }
    } catch (error) {
      console.error('Discovery:', error.message)
      await sleep(60000)
    }
    report()
    if (!options.limit && count < 50 && ![...queue.keys()].some(due)) await sleep(60000)
  }
}

export async function collect(args, startAtlas = false) {
  const { values } = parseArgs({ args, options: {
    verbose: { type: 'boolean', short: 'v' }, status: { type: 'boolean' },
    limit: { type: 'string' }, 'production-first': { type: 'boolean' },
  } })
  if (values.limit !== undefined && !/^[1-9]\d{0,5}$/.test(values.limit)) {
    throw new Error('Expected --limit to be a positive number of attempts, up to 999999')
  }
  const lock = createServer(socket => socket.destroy())
  if (values.status) return run('.artifacts/collection', values)
  lock.listen(48763, '127.0.0.1')
  await once(lock, 'listening').catch(error => {
    if (error.code === 'EADDRINUSE') throw new Error('A collector is already running. Use the existing Atlas or wait for it to finish.')
    throw error
  })
  let server
  try {
    if (startAtlas) {
      const { launchAtlas } = await import('./download-atlas.mjs')
      server = await launchAtlas()
    }
    await run('.artifacts/collection', {
      ...values, discover: startAtlas, 'production-first': startAtlas || values['production-first'],
      limit: values.limit && Number(values.limit),
    })
    if (server) {
      lock.close()
      console.log('Download complete. Press Ctrl+C to close the Atlas.')
      await once(server, 'close')
    }
  } finally {
    server?.close()
    if (lock.listening) lock.close()
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await collect(process.argv.slice(2))
}
