import { mkdir, writeFile, readFile, rename, rm } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import { createServer } from 'vite'
import { base, validatePage } from './mactutor-validation.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { offline: { type: 'boolean' }, help: { type: 'boolean' } },
})
const job = 'mathematicians'
const usage = 'npm run --silent download -- mathematicians [--offline]'
if (values.help) {
  console.log(usage)
  process.exit(0)
}
const requested = positionals[0] ?? (process.env.npm_lifecycle_event === 'download' ? undefined : job)
if (requested !== job || positionals.length > 1) {
  throw new Error(usage)
}
const directory = '.artifacts/mactutor'
const output = directory + '/biographies.json'
await mkdir(directory, { recursive: true })

async function save(path, data) {
  const temporary = path + '.' + randomUUID()
  try {
    await writeFile(temporary, JSON.stringify(data, null, 2) + '\n')
    await rename(temporary, path)
  } finally {
    await rm(temporary, { force: true })
  }
}

async function download(letter) {
  const url = base + 'letter-' + letter + '/'
  const response = await fetch(url, { signal: AbortSignal.timeout(30000), redirect: 'error' })
  if (!response.ok) throw new Error(url + ' returned ' + response.status)
  const html = await response.text()
  if (!html.includes('</html>')) throw new Error('Incomplete response for ' + url)
  const rows = []
  for (const match of html.matchAll(/<li><a href="\.\.\/(?!chronological\/|category-)([^/"]+)\/">(.*?)<\/a>(.*?)<\/li>/gs)) {
    const [, id, label, suffix] = match
    const dates = suffix.replace(/<[^>]+>/g, '').trim().replace(/^\((.*)\)$/, '$1')
    const name = label.replace(/<[^>]+>/g, '').replaceAll('&#39;', "'").replaceAll('&amp;', '&')
    rows.push({ id, name, dates })
  }
  const expected = html.match(/<li><a href="\.\.\/(?!chronological\/|category-)[^/"]+\/">/g)?.length
  if (!rows.length || rows.length !== expected) {
    throw new Error(url + ' parsed ' + rows.length + ' of ' + expected + ' rows')
  }
  return { url, fetchedAt: new Date().toISOString(), rows }
}

const records = new Map()
const sources = []
const knownDates = new Map()
const previous = await readFile(output, 'utf8').catch(error => {
  if (error.code !== 'ENOENT') throw error
})
const counts = new Map(previous ? JSON.parse(previous).sources.map(source => [source.url, source.count]) : [])
const pages = new Map()
for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
  const path = directory + '/' + letter + '.json'
  const page = values.offline ? JSON.parse(await readFile(path, 'utf8')) : await download(letter)
  validatePage(page, letter, knownDates, counts.get(page?.url))
  if (!values.offline) {
    pages.set(path, page)
    await delay(1000)
  }
  sources.push({ url: page.url, fetchedAt: page.fetchedAt, count: page.rows.length })
  for (const { id, name, dates } of page.rows) {
    const url = base + id + '/'
    if (!records.has(url)) records.set(url, { url, names: [], dates: [], indexes: [], catalogueLeads: [] })
    const record = records.get(url)
    if (!record.names.includes(name)) record.names.push(name)
    if (!record.dates.includes(dates)) record.dates.push(dates)
    if (!record.indexes.includes(letter)) record.indexes.push(letter)
  }
}

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] } })
try {
  const { reviewedEntities } = await vite.ssrLoadModule('/src/catalog.ts')
  for (const person of reviewedEntities.filter(entity => entity.kind === 'person')) {
    for (const source of person.sources) {
      const record = records.get(source.url)
      if (record && !record.catalogueLeads.includes(person.id)) record.catalogueLeads.push(person.id)
    }
  }
} finally {
  await vite.close()
}
const biographies = [...records.values()]
const leads = biographies.filter(record => record.catalogueLeads.length).length
for (const [path, page] of pages) await save(path, page)
await save(output, { sources, biographies })
console.log(JSON.stringify({
  job, mode: values.offline ? 'offline' : 'live', output, indexes: sources.length,
  rows: sources.reduce((total, source) => total + source.count, 0),
  biographyUrls: records.size, citationLeads: leads,
  missingDates: biographies.filter(record => !record.dates.some(Boolean)).length,
}))
