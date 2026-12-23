import { parseArgs } from 'node:util'
import { readdir, mkdir } from 'node:fs/promises'
import { createServer } from 'vite'
import { advance, discover, optional, save } from './world-index.mjs'
import { validatePage, base } from './mactutor-validation.mjs'
import { fetchCandidates } from './import-wikidata.mjs'

const { values } = parseArgs({ options: {
  rounds: { type: 'string', default: '0' }, census: { type: 'boolean' }, bundle: { type: 'boolean' },
  reconcile: { type: 'boolean' },
} })
if (!/^\d{1,4}$/.test(values.rounds)) throw new Error('Expected 0 to 9999 rounds')
if (values.census) await discover()
const root = '.artifacts/world'
await mkdir(root, { recursive: true })
if (+values.rounds) await advance(+values.rounds)

const vite = await createServer({ server: { middlewareMode: true, ws: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] } })
let catalog
try { catalog = await vite.ssrLoadModule('/src/catalog.ts') }
finally { await vite.close() }

const people = catalog.reviewedEntities.filter(person => person.kind === 'person')
const byCitation = new Map()
for (const person of people) {
  for (const url of new Set(person.sources.map(source => source.url))) {
    if (!byCitation.has(url)) byCitation.set(url, [])
    byCitation.get(url).push(person)
  }
}
const known = new Map(people.filter(p => p.wikidataId).map(p => [p.wikidataId, p.id]))
if (values.reconcile) {
  const candidates = await fetchCandidates([...known.keys()],
    process.env.MATLAS_WIKIMEDIA_CONTACT || 'https://github.com/Grifunf/matlas')
  await save(root + '/catalogue.json', { candidates })
}
const clean = name => catalog.normalize(name).replace(/[^\p{L}\p{N}]/gu, '')
const names = new Map()
for (const person of people) for (const name of [person.name, ...person.aliases ?? []]) {
  const key = clean(name)
  if (!names.has(key)) names.set(key, new Set())
  names.get(key).add(person.id)
}

const dates = new Map()
const archive = new Map()
const snapshot = await optional('.artifacts/mactutor/biographies.json')
for (const letter of 'abcdefghijklmnopqrstuvwxyz') {
  const page = await optional('.artifacts/mactutor/' + letter + '.json')
  validatePage(page, letter, dates)
  const source = snapshot.sources.find(s => s.url === page.url)
  if (source?.fetchedAt !== page.fetchedAt || source.count !== page.rows.length) throw new Error('Refresh incomplete at ' + letter)
  for (const { id, name } of page.rows) {
    if (!archive.has(id)) archive.set(id, new Set())
    archive.get(id).add(name.split(', ').reverse().join(' ').replace(/\s+/g, ' ').trim())
  }
}

const items = new Map()
const files = (await readdir(root)).filter(f => /^(archive|occupation)-\d+\.json$/.test(f)).sort()
const claims = (item, key) => (item.statements[key] ?? []).filter(c => c.rank !== 'deprecated' && c.type === 'value')
function ingest(batch) {
  for (const item of batch.candidates) {
    if (!/^Q[1-9]\d*$/.test(item.id) || !Number.isSafeInteger(item.provenance.revision)) throw new Error('Invalid item')
    const revision = item.provenance.revision
    if ((items.get(item.id)?.revision ?? 0) > revision) continue
    // Keep full references on disk, retaining only the fields needed for this comparison.
    items.set(item.id, {
      id: item.id, revision, title: item.title, aliases: item.aliases,
      human: claims(item, 'instanceOf').some(c => c.value.id === 'Q5'),
      mathematician: claims(item, 'occupation').some(c => c.value.id === 'Q170790'),
      slugs: claims(item, 'macTutor').map(c => c.value),
    })
  }
}
ingest(await optional('.artifacts/wikidata-candidates.json', { candidates: [] }))
ingest(await optional(root + '/catalogue.json', { candidates: [] }))
for (const file of files) ingest(await optional(root + '/' + file))
const census = await optional('.artifacts/world.json', { archive: [], occupation: [] })
const links = new Map()
const linked = new Set()
function link(q, slug) {
  if (!/^Q[1-9]\d*$/.test(q)) throw new Error('Bad QID')
  if (!archive.has(slug)) return
  if (!links.has(slug)) links.set(slug, new Set())
  links.get(slug).add(q)
  linked.add(q)
}
for (const [q, slug] of census.archive) link(q, slug)
for (const item of items.values()) {
  if (item.human) for (const slug of item.slugs) link(item.id, slug)
}

const index = []
const review = []
for (const [slug, labels] of archive) {
  const citations = byCitation.get(base + slug + '/') ?? []
  const ids = [...links.get(slug) ?? []]
  const conflict = ids.length > 1 || (ids.length === 1 && citations.some(p => p.wikidataId) &&
    !citations.some(p => ids.includes(p.wikidataId)))
  const q = conflict ? '' : ids[0] ?? ''
  const matches = [...new Set([...labels].flatMap(name => [...names.get(clean(name)) ?? []]))]
  const record = known.get(q) ?? ''
  review.push({ slug, ids, record, conflict, citations: citations.map(p => p.id), matches })
  index.push({ slug, names: [...labels], dates: dates.get(slug) ?? '', q, record })
}
for (const item of items.values()) {
  if (linked.has(item.id) || known.has(item.id) || !item.human || !item.mathematician) continue
  const labels = [item.title, ...item.aliases]
  if (labels.some(s => typeof s !== 'string' || /[<>\p{Cc}]/u.test(s) || s.length > 500)) throw new Error('Invalid label')
  index.push({ slug: '', names: labels, dates: '', q: item.id, record: '' })
}
const summary = {
  archive: archive.size, citationLeads: review.filter(r => r.citations.length).length,
  linked: review.filter(r => r.ids.length === 1 && !r.conflict).length,
  catalogueOverlap: review.filter(r => r.record).length,
  sharedCitations: review.filter(r => r.citations.length > 1).length,
  conflicts: review.filter(r => r.conflict).length, unresolved: review.filter(r => !r.ids.length).length,
  stagedItems: items.size, additionalOccupationLeads: index.length - archive.size,
  censusOccupation: census.occupation.length,
}
await save(root + '/report.json', { summary, review })
if (values.bundle) {
  const previous = await optional('src/source-index.json', [])
  if (index.length < previous.length * 0.9 ||
      index.filter(row => row.q).length < previous.filter(row => row.q).length * 0.9) {
    throw new Error('Review missing caches or index losses above 10% before bundling')
  }
  await save('src/source-index.json', index)
}
console.log(JSON.stringify(summary))
