import { setTimeout as delay } from 'node:timers/promises'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const endpoint = 'https://www.wikidata.org/w/api.php'
const wikipedia = 'https://en.wikipedia.org/w/api.php'
const suggestedItems = ['Q9038', 'Q8747']
const fields = {
  P31: 'instanceOf', P569: 'birthDate', P570: 'deathDate', P19: 'birthplace', P20: 'deathPlace',
  P625: 'coordinates', P937: 'workLocation', P69: 'educatedAt', P108: 'employer', P27: 'citizenship',
  P101: 'fieldOfWork', P106: 'occupation', P577: 'publicationDate', P50: 'author', P571: 'inception',
  P1066: 'studentOf', P184: 'doctoralAdvisor', P1563: 'macTutor',
}

export function asCandidate(item) {
  const statements = Object.fromEntries(Object.entries(fields).flatMap(([property, label]) => {
    const claims = item.claims?.[property]
    if (!Array.isArray(claims) || !claims.length) return []
    return [[label, claims.map(({ id, rank, mainsnak, qualifiers, references }) => ({
      id, rank, type: mainsnak.snaktype, value: mainsnak.datavalue?.value, qualifiers, references,
    }))]]
  }))
  return {
    id: item.id,
    title: item.labels?.en?.value ?? item.sitelinks?.enwiki?.title ?? item.id,
    description: item.descriptions?.en?.value,
    aliases: item.aliases?.en?.map(alias => alias.value) ?? [],
    statements,
    provenance: {
      wikidata: 'https://www.wikidata.org/wiki/' + item.id,
      revision: item.lastrevid,
      wikipedia: item.sitelinks?.enwiki?.url,
      wikipediaTitle: item.sitelinks?.enwiki?.title,
    },
  }
}

export async function requestJson(service, query, contact, fetcher) {
  const host = new URL(service).hostname
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetcher(service + '?' + new URLSearchParams({ ...query, format: 'json', maxlag: '5' }), {
      headers: { Accept: 'application/json', 'User-Agent': `Matlas/0.1 (catalogue import; ${contact})` },
      signal: AbortSignal.timeout(20000), redirect: 'error',
    })
    const data = response.ok ? await response.json() : null
    if (response.status === 429 || response.status === 503 || data?.error?.code === 'maxlag') {
      if (attempt === 2) throw new Error(host + ' is busy. Retry the import later.')
      const header = response.headers.get('Retry-After')
      const seconds = header ? (Number(header) || (Date.parse(header) - Date.now()) / 1000) : 5
      if (seconds > 60) throw new Error(host + ' asked for a pause of more than a minute. Retry later.')
      await delay(Math.max(1, seconds || 5) * 1000)
      continue
    }
    if (!data || data.error) throw new Error(host + ' request failed: ' + (data?.error?.code ?? response.status))
    return data
  }
}

function resolveRedirect(value, redirects) {
  const visited = new Set()
  while (redirects.has(value)) {
    if (visited.has(value)) throw new Error('Wikimedia returned a redirect loop.')
    visited.add(value)
    value = redirects.get(value)
  }
  return value
}

function requireContact(contact) {
  if (!contact || !/^[\x20-\x7e]{4,200}$/.test(contact)) {
    throw new Error('Set MATLAS_WIKIMEDIA_CONTACT to an email address or a project contact URL.')
  }
}

function wikipediaOrigin(edition) {
  if (!/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(edition) || edition.length > 20) {
    throw new Error('Provide a Wikipedia edition code, such as en or pl.')
  }
  return 'https://' + edition + '.wikipedia.org'
}

export async function discoverCategory(category, limit, contact, fetcher = fetch, previous, edition = previous?.edition ?? 'en') {
  if (!/^Category:[^|\r\n]+$/u.test(category) || !category.slice(9).trim()) {
    throw new Error('Provide a Wikipedia title starting with the canonical Category: prefix.')
  }
  const origin = wikipediaOrigin(edition)
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw new Error('Category limit must be an integer from 1 to 50.')
  }
  if (previous && !previous.continuation) return previous
  requireContact(contact)
  const pages = new Map(previous?.pages.map(page => [page.pageId, page]))
  const target = pages.size + limit
  const seenCursors = new Set()
  let continuation = previous?.continuation
  do {
    const cursor = continuation?.gcmcontinue
    if (seenCursors.has(cursor)) throw new Error('Wikipedia repeated a category cursor.')
    seenCursors.add(cursor)
    const data = await requestJson(origin + '/w/api.php', {
      action: 'query', generator: 'categorymembers', gcmtitle: category,
      gcmnamespace: '0', gcmtype: 'page', gcmlimit: String(target - pages.size),
      prop: 'pageprops|revisions', ppprop: 'wikibase_item', rvprop: 'ids|timestamp', formatversion: '2',
      ...(cursor ? { continue: continuation.continue, gcmcontinue: cursor } : {}),
    }, contact, fetcher)
    if (data.query?.pages !== undefined && !Array.isArray(data.query.pages)) {
      throw new Error('Wikipedia category response did not contain a page list.')
    }
    for (const { pageid, title, pageprops, revisions } of data.query?.pages ?? []) {
      const item = pageprops?.wikibase_item
      const revision = revisions?.[0]
      const article = revision?.revid ? {
        revision: revision.revid, timestamp: revision.timestamp,
        url: origin + '/wiki/Special:PermanentLink/' + revision.revid,
      } : pages.get(pageid)?.article
      pages.set(pageid, { pageId: pageid, title, wikidataId: /^Q[1-9]\d*$/.test(item) ? item : null,
        ...(article ? { article } : {}) })
    }
    continuation = data.continue
  } while (continuation && pages.size < target)
  return {
    category, edition, url: origin + '/wiki/' + encodeURIComponent(category.replaceAll(' ', '_')),
    pages: [...pages.values()], continuation,
  }
}

export async function discoverList(title, edition, contact, fetcher = fetch, revision) {
  const origin = wikipediaOrigin(edition)
  if (!title.trim() || /[|\r\n]/u.test(title)) throw new Error('Provide one Wikipedia list title.')
  if (revision !== undefined && (!Number.isSafeInteger(revision) || revision <= 0)) {
    throw new Error('Provide a positive Wikipedia revision ID.')
  }
  requireContact(contact)
  const data = await requestJson(origin + '/w/api.php', {
    action: 'parse', ...(revision ? { oldid: revision } : { page: title, redirects: '1' }),
    prop: 'wikitext|revid', formatversion: '2',
  }, contact, fetcher)
  const parsed = data.parse
  if (!parsed?.revid || !parsed.title || typeof parsed.wikitext !== 'string' || (revision && parsed.revid !== revision)) {
    throw new Error('Wikipedia did not return the requested list revision.')
  }
  if (revision && parsed.title.replaceAll('_', ' ') !== title.trim().replaceAll('_', ' ')) {
    throw new Error('The requested revision belongs to a different Wikipedia title.')
  }
  const rows = [...parsed.wikitext.matchAll(/^[ \t]*\{\{\s*Wdtable[ _]+row\/person3\b([^\n]*?)\}\}[ \t]*$/gimu)]
  if (!rows.length) throw new Error('The list revision has no supported Wikidata person rows.')
  const ids = new Set(rows.map(([, parameters]) => {
    const id = /(?:^|\|)\s*qid\s*=\s*(Q[1-9]\d*)\s*(?=\||$)/iu.exec(parameters)?.[1]
    if (!id) throw new Error('A Wikipedia list row is missing a valid Wikidata ID.')
    return id.toUpperCase()
  }))
  return {
    list: parsed.title, edition, revision: parsed.revid, rowCount: rows.length,
    url: origin + '/wiki/Special:PermanentLink/' + parsed.revid,
    pages: [...ids].map(wikidataId => ({ wikidataId })),
  }
}

export async function discoverOccupation(occupation, citizenship, limit, contact, fetcher = fetch) {
  if ([occupation, citizenship].some(id => !/^Q[1-9]\d*$/.test(id))) {
    throw new Error('Provide Wikidata IDs for both occupation and citizenship.')
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new Error('Occupation sample limit must be an integer from 1 to 50.')
  requireContact(contact)
  const search = `haswbstatement:P31=Q5 haswbstatement:P106=${occupation} haswbstatement:P27=${citizenship}`
  const data = await requestJson(endpoint, {
    action: 'query', list: 'search', srsearch: search, srnamespace: '0', srlimit: String(limit),
    srprop: '', formatversion: '2',
  }, contact, fetcher)
  if (!Array.isArray(data.query?.search)) throw new Error('Wikidata did not return occupation search results.')
  const ids = new Set(data.query.search.map(({ title }) => {
    if (!/^Q[1-9]\d*$/.test(title)) throw new Error('Wikidata returned a non-item search result.')
    return title
  }))
  return {
    occupation, citizenship, limit, query: search, retrievedAt: new Date().toISOString(),
    pages: [...ids].map(wikidataId => ({ wikidataId })), continuation: data.continue,
  }
}

export async function fetchCandidates(ids, contact, fetcher = fetch) {
  if (!ids.length || ids.some(id => !/^Q[1-9]\d*$/.test(id))) {
    throw new Error('Provide Wikidata item IDs such as Q9038 and Q8747.')
  }
  requireContact(contact)
  const unique = [...new Set(ids)]
  const byId = new Map()
  for (let index = 0; index < unique.length; index += 25) {
    const batch = unique.slice(index, index + 25)
    const data = await requestJson(endpoint, {
      action: 'wbgetentities', ids: batch.join('|'), languages: 'en', sitefilter: 'enwiki',
      props: 'info|labels|descriptions|aliases|claims|sitelinks/urls',
    }, contact, fetcher)
    if (!data.entities) throw new Error('Wikidata response did not contain entities.')
    const redirects = new Map((data.redirects ?? []).map(({ from, to }) => [from, to]))
    for (const id of batch) {
      const item = data.entities[resolveRedirect(id, redirects)] ?? data.entities[id]
      if (!item || Object.hasOwn(item, 'missing')) throw new Error('Wikidata item was not found: ' + id)
      if (!byId.has(item.id)) byId.set(item.id, asCandidate(item))
      if (item.id !== id) (byId.get(item.id).provenance.redirectedFrom ??= []).push(id)
    }
  }
  const candidates = [...byId.values()]
  const titles = [...new Set(candidates.map(item => item.provenance.wikipediaTitle).filter(Boolean))]
  const articles = new Map()
  for (let index = 0; index < titles.length; index += 25) {
    const batch = titles.slice(index, index + 25)
    const pages = new Map()
    const redirects = new Map()
    let continuation
    do {
      const data = await requestJson(wikipedia, {
        action: 'query', prop: 'revisions', rvprop: 'ids|timestamp', formatversion: '2', redirects: '1',
        titles: batch.join('|'), ...continuation,
      }, contact, fetcher)
      if (!Array.isArray(data.query?.pages)) throw new Error('Wikipedia response did not contain pages.')
      for (const { from, to } of [...(data.query.normalized ?? []), ...(data.query.redirects ?? [])]) redirects.set(from, to)
      for (const page of data.query.pages) pages.set(page.title, page)
      continuation = data.continue
    } while (continuation)
    for (const requestedTitle of batch) {
      const title = resolveRedirect(requestedTitle, redirects)
      const revision = pages.get(title)?.revisions?.[0]
      articles.set(requestedTitle, revision?.revid ? {
        status: 'pinned', title, revision: revision.revid, timestamp: revision.timestamp,
        url: 'https://en.wikipedia.org/wiki/Special:PermanentLink/' + revision.revid,
      } : { status: 'missing-revision', title })
    }
  }
  return candidates.map(candidate => ({
    ...candidate,
    provenance: {
      ...candidate.provenance,
      article: articles.get(candidate.provenance.wikipediaTitle) ?? { status: 'no-sitelink' },
    },
  }))
}

export function reviewCandidates(candidates, entities, normalize) {
  const key = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return candidates.map(candidate => {
    const proposedNames = [candidate.title, ...candidate.aliases].filter(name => name !== candidate.id)
    const keys = new Set(proposedNames.map(key))
    const catalogueMatches = entities.flatMap(entity => {
      const currentNames = [entity.name, ...(entity.aliases ?? [])]
      const sharedNames = currentNames.filter(name => keys.has(key(name)))
      const sameId = entity.wikidataId === candidate.id ||
        candidate.provenance.redirectedFrom?.includes(entity.wikidataId)
      if (!sameId && !sharedNames.length) return []
      return [{
        reason: sameId ? 'wikidata-id' : 'name-or-alias',
        sharedNames,
        current: {
          id: entity.id, wikidataId: entity.wikidataId, name: entity.name, aliases: entity.aliases ?? [],
          kind: entity.kind, disciplines: entity.disciplines, branches: entity.branches,
          dates: entity.dates, places: entity.places, sources: entity.sources,
        },
        possibleNewNames: proposedNames.filter(name => !currentNames.some(current => key(current) === key(name))),
      }]
    })
    return { ...candidate, catalogueMatches }
  })
}

const relationshipRules = [
  ['author', 'written by', 'publication', 'person'],
  ['employer', 'worked at', 'person', 'institution'],
  ['educatedAt', 'studied at', 'person', 'institution'],
  ['studentOf', 'student of', 'person', 'person'],
  ['doctoralAdvisor', 'student of', 'person', 'person'],
]

export function reviewRelationships(candidates, entities, relationships) {
  const byQid = new Map(entities.filter(entity => entity.wikidataId).map(entity => [entity.wikidataId, entity]))
  const edgeKey = (from, type, to) => JSON.stringify([from, type, to])
  const existing = new Set(relationships.map(edge => edgeKey(edge.from, edge.type, edge.to)))
  for (const candidate of candidates) {
    const ids = [candidate.id, ...(candidate.provenance.redirectedFrom ?? [])]
    const entity = ids.map(id => byQid.get(id)).find(Boolean)
    if (entity) for (const id of ids) byQid.set(id, entity)
  }
  return candidates.flatMap(candidate => relationshipRules.flatMap(([field, type, fromKind, toKind]) =>
    (candidate.statements[field] ?? []).map(statement => {
      const targetId = statement.value?.id ?? null
      const from = byQid.get(candidate.id)
      const to = byQid.get(targetId)
      let status = 'review'
      if (statement.rank === 'deprecated') status = 'deprecated'
      else if (!from || !to) status = 'unresolved'
      else if (from.id === to.id || from.kind !== fromKind || to.kind !== toKind) status = 'incompatible'
      else if (existing.has(edgeKey(from.id, type, to.id))) status = 'existing'
      return {
        type, field, status, fromQid: candidate.id, toQid: targetId,
        from: from?.id ?? null, to: to?.id ?? null, sourceRevision: candidate.provenance.revision, statement,
      }
    })))
}

export function measureCoverage(discovery, candidates) {
  const items = new Map()
  for (const candidate of candidates) {
    for (const id of [candidate.id, ...(candidate.provenance.redirectedFrom ?? [])]) items.set(id, candidate)
  }
  const summarize = sources => {
    const unique = new Map(sources.flatMap(source => source.pages.map(page => {
      const item = items.get(page.wikidataId)
      return [item?.id ?? page.wikidataId ?? (source.edition ?? 'en') + ':page:' + page.pageId, {
        linked: Boolean(page.wikidataId),
        matched: item?.catalogueMatches.some(match => match.reason === 'wikidata-id') ?? false,
      }]
    })))
    const entries = [...unique.values()]
    const matched = entries.filter(entry => entry.matched).length
    return {
      inventoried: entries.length, matched, unmatched: entries.length - matched,
      unlinked: entries.filter(entry => !entry.linked).length,
      percent: entries.length ? Math.round(matched * 1000 / entries.length) / 10 : null,
    }
  }
  return {
    ...summarize(discovery),
    categories: discovery.filter(source => source.category).map(source => ({
      category: source.category, edition: source.edition ?? 'en', exhausted: !source.continuation, ...summarize([source]),
    })),
    lists: discovery.filter(source => source.list).map(source => ({
      list: source.list, edition: source.edition, revision: source.revision, rowCount: source.rowCount, ...summarize([source]),
    })),
    occupations: discovery.filter(source => source.occupation).map(source => ({
      occupation: source.occupation, citizenship: source.citizenship, limit: source.limit, ...summarize([source]),
    })),
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      category: { type: 'string', multiple: true, default: [] },
      list: { type: 'string' },
      'list-revision': { type: 'string' },
      occupation: { type: 'string' },
      citizenship: { type: 'string' },
      edition: { type: 'string', default: 'en' },
      limit: { type: 'string', default: '12' },
      resume: { type: 'string' },
      help: { type: 'boolean' },
    },
  })
  if (values.help) {
    console.log('npm run import:wikidata -- [QID ...] [--category "Category:Title" ...] [--limit N]\n' +
      'Use --resume MANIFEST to continue its saved categories. Use --edition CODE for new categories.\n' +
      'Use --list TITLE [--list-revision ID] for a Wikipedia list with Wikidata person rows.\n' +
      'Use --occupation QID --citizenship QID for a bounded Wikidata occupation sample.\n' +
      'The limit applies to new pages per category.\n' +
      'Set MATLAS_WIKIMEDIA_CONTACT to your Wikimedia API contact.')
    return
  }
  const contact = process.env.MATLAS_WIKIMEDIA_CONTACT
  if (values['list-revision'] && !values.list) throw new Error('--list-revision requires --list.')
  if (Boolean(values.occupation) !== Boolean(values.citizenship)) throw new Error('Provide both --occupation and --citizenship.')
  const previous = values.resume ? JSON.parse(await readFile(values.resume, 'utf8')) : null
  if (previous && (!Array.isArray(previous.discovery) || !previous.discovery.length || !Array.isArray(previous.candidates))) {
    throw new Error('Resume requires a manifest with discovery sources and candidates.')
  }
  const discovery = []
  const sources = [...(previous?.discovery ?? [])].map(source => ({
    category: source.category, edition: source.edition ?? 'en', previous: source,
  }))
  for (const category of new Set(values.category)) {
    if (!sources.some(source => source.category === category && source.edition === values.edition)) {
      sources.push({ category, edition: values.edition })
    }
  }
  for (const source of sources) {
    discovery.push(source.previous && !source.category ? source.previous :
      await discoverCategory(source.category, Number(values.limit), contact, fetch, source.previous, source.edition))
  }
  if (values.list !== undefined) {
    const revision = values['list-revision'] === undefined ? undefined : Number(values['list-revision'])
    const source = await discoverList(values.list, values.edition, contact, fetch, revision)
    if (!discovery.some(saved => saved.list === source.list && saved.edition === source.edition && saved.revision === source.revision)) {
      discovery.push(source)
    }
  }
  if (values.occupation) {
    discovery.push(await discoverOccupation(values.occupation, values.citizenship, Number(values.limit), contact))
  }
  const ids = discovery.length ? [
    ...positionals, ...discovery.flatMap(source => source.pages.flatMap(page => page.wikidataId ? [page.wikidataId] : [])),
  ] : positionals.length ? positionals : suggestedItems
  const savedCandidates = previous?.candidates ?? []
  const knownIds = new Set(savedCandidates.flatMap(candidate => [candidate.id, ...(candidate.provenance.redirectedFrom ?? [])]))
  const pending = ids.filter(id => !knownIds.has(id))
  const refreshed = pending.length ? await fetchCandidates(pending, contact) : []
  const byId = new Map(savedCandidates.map(candidate => [candidate.id, candidate]))
  for (const candidate of refreshed) {
    const saved = byId.get(candidate.id)
    if (saved) {
      saved.provenance.redirectedFrom = [...new Set([
        ...(saved.provenance.redirectedFrom ?? []), ...(candidate.provenance.redirectedFrom ?? []),
      ])]
    } else byId.set(candidate.id, candidate)
  }
  const candidates = [...byId.values()]
  const { createServer } = await import('vite')
  const vite = await createServer({
    root: fileURLToPath(new URL('../', import.meta.url)),
    server: { middlewareMode: true, ws: false, watch: null }, appType: 'custom',
    optimizeDeps: { noDiscovery: true, include: [] },
  })
  let reviewed
  let relationshipProposals
  try {
    const { reviewedEntities: entities, normalize, relationships } = await vite.ssrLoadModule('/src/catalog.ts')
    reviewed = reviewCandidates(candidates, entities, normalize)
    relationshipProposals = reviewRelationships(reviewed, entities, relationships)
  } finally {
    await vite.close()
  }
  const directory = fileURLToPath(new URL('../.artifacts/', import.meta.url))
  const output = resolve(directory, 'wikidata-candidates.json')
  const temporary = resolve(directory, randomUUID() + '.json.tmp')
  await mkdir(directory, { recursive: true })
  try {
    await writeFile(temporary, JSON.stringify({
      wikidataLicense: 'CC0-1.0', fetchedAt: new Date().toISOString(), discovery, candidates: reviewed,
      coverage: measureCoverage(discovery, reviewed), relationshipProposals,
    }, null, 2) + '\n')
    await rename(temporary, output)
  } finally {
    await rm(temporary, { force: true })
  }
  console.log(`Staged ${candidates.length} Wikidata items for review in ${output}`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  main().catch(error => { console.error(error.message); process.exitCode = 1 })
}

