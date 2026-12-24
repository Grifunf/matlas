import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { run } from './collect.mjs'
import { launchAtlas } from './download-atlas.mjs'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import { chromium, expect, firefox, webkit } from '@playwright/test'
import { createServer } from 'vite'
import { discoverCategory, discoverList, discoverOccupation, fetchCandidates, measureCoverage, reviewCandidates, reviewRelationships } from './import-wikidata.mjs'
import { checkContent } from './check-release.mjs'

const artifacts = new URL('../.artifacts/', import.meta.url)
mkdirSync(artifacts, { recursive: true })

async function verifyCatalogue() {
  const vite = await createServer({
    server: { middlewareMode: true }, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
  })
  try {
    const { entities, entityById, filtersDefault, normalize, places, relationships, relatedTo, relatedPlaceCoordinates, visibleIn, visibleMapRecords } = await vite.ssrLoadModule('/src/catalog.ts')
    await verifyImport(entities, normalize)
    const { extent, formatRange, formatYear, range } = await vite.ssrLoadModule('/src/schema.ts')
    const { frameStart, playbackBounds, useAtlas } = await vite.ssrLoadModule('/src/store.ts')
    const { connectionSegments } = await vite.ssrLoadModule('/src/map-geometry.ts')
    const { portraits } = await vite.ssrLoadModule('/src/portraits.ts')
    const externalIds = entities.flatMap(record => record.wikidataId ? [record.wikidataId] : [])
    assert.ok(externalIds.every(id => /^Q[1-9]\d*$/.test(id)), 'Wikidata IDs use their canonical format')
    assert.equal(new Set(externalIds).size, externalIds.length, 'Wikidata IDs are unique')
    assert.deepEqual(entities.filter(e => e.wikidataId === 'Q935').map(e => e.id), ['newton'])
    assert.deepEqual(entities.filter(e => e.wikidataId === 'Q227897').map(e => e.id), ['johann-bernoulli'])
    const ids = new Set(entities.map(record => record.id))
    assert.equal(ids.size, entities.length, 'Entity identifiers are unique')
    assert.ok(entities.length >= 100, 'The catalogue contains at least 100 records')
    assert.equal(formatYear(0), '1 BCE')
    assert.equal(normalize('Łazarski'), normalize('Lazarski'))
    assert.equal(formatYear(1), '1 CE')
    assert.equal(formatRange(range(-1, 1)), '1 BCE – 1 CE')
    assert.equal(visibleIn(range(-300), range(1000), 'cumulative'), true)
    assert.equal(visibleIn(range(-300), range(1000), 'period'), false)
    const mapRecord = (id, selection, mode, playback = null) =>
      visibleMapRecords(filtersDefault, selection, mode, playback).find(({ entity }) => entity.id === id)
    assert.equal(mapRecord('al-khwarizmi', range(800), 'period'), undefined, 'Baghdad uses the dated work assertion')
    assert.equal(mapRecord('al-khwarizmi', range(825), 'period').locations[0].place, 'baghdad')
    assert.equal(mapRecord('al-khwarizmi', range(825), 'cumulative', range(780, 812)), undefined)
    assert.equal(mapRecord('al-khwarizmi', range(825), 'cumulative', range(780, 813)).locations[0].place, 'baghdad')
    assert.equal(mapRecord('banach', range(1900), 'period'), undefined, 'Lviv uses Banach’s dated appointment')
    assert.equal(mapRecord('banach', range(1922), 'period').locations[0].place, 'lviv')
    assert.equal(mapRecord('plato', range(-380), 'period').locations[0].place, 'athens')
    const fixture = {
      q: 'Q9876543210', names: ['Publication fixture'], fetchedAt: '2026-01-01T12:00:00Z',
      excerpt: 'A pinned source biography.', articleRevision: '123',
    }
    useAtlas.getState().publishCollection([fixture, { ...fixture, q: 'Q859', names: ['Wrong name'] }])
    assert.equal(entityById.plato.name, 'Plato')
    assert.equal(entityById['wikidata-' + fixture.q], undefined)
    useAtlas.getState().publishCollection([{ ...fixture, lifespan: { start: 1870, end: 1930, revision: 456 } }])
    assert.equal(mapRecord('wikidata-' + fixture.q, range(1900), 'period').entity.name, fixture.names[0])
    assert.deepEqual(entityById['wikidata-' + fixture.q].places, [])
    useAtlas.getState().publishCollection([fixture])
    assert.equal(entityById['wikidata-' + fixture.q], undefined)
    assert.deepEqual(mapRecord('liu-commentary', range(263), 'period').locations, [])
    assert.equal(relatedTo('takebe-katahiro').find(edge => edge.entity.id === 'seki-takakazu').incoming, false)
    assert.equal(relatedTo('seki-takakazu').find(edge => edge.entity.id === 'takebe-katahiro').incoming, true)
    assert.equal(relatedTo('banach').find(edge => edge.entity.id === 'hugo-steinhaus')?.type, 'collaborated with')
    assert.equal(relatedTo('helena-rasiowa').find(edge => edge.entity.id === 'andrzej-mostowski')?.type, 'student of')
    assert.equal(relatedTo('agnieszka-malinowska').find(edge => edge.entity.id === 'malgorzata-klimek')?.type, 'collaborated with')
    assert.equal(mapRecord('izabella-laba', range(2014), 'period').locations[0].place, 'seoul')
    assert.equal(mapRecord('izabella-laba', range(2013), 'period'), undefined)
    assert.equal(mapRecord('jerzy-los', range(1952), 'period').locations[0].place, 'torun')
    assert.equal(mapRecord('jerzy-los', range(1951), 'period'), undefined)
    assert.equal(relatedTo('alfred-tarski').find(edge => edge.entity.id === 'stanislaw-lesniewski')?.type, 'student of')
    const periodRecords = year => visibleMapRecords(filtersDefault, range(year), 'period', null)
    assert.deepEqual(relatedPlaceCoordinates('kazimierz-zorawski', 'krakow', periodRecords(1895)), [places.leipzig.coordinates])
    assert.deepEqual(relatedPlaceCoordinates('kazimierz-zorawski', 'krakow', periodRecords(1900)), [])
    const pacific = [[[170, 20], [180, 30]], [[-180, 30], [-170, 40]]]
    assert.deepEqual(connectionSegments([170, 20], [-170, 40]), pacific)
    assert.deepEqual(connectionSegments([-170, 40], [170, 20]), pacific.map(segment => [...segment].reverse()).reverse())
    assert.deepEqual(connectionSegments([180, 20], [-170, 40]), [[[-180, 20], [-170, 40]]])
    assert.deepEqual(connectionSegments([170, 20], [-180, 40]), [[[170, 20], [180, 40]]])
    assert.deepEqual(connectionSegments([-180, 20], [180, 40]), [[[-180, 20], [-180, 40]]])
    assert.deepEqual(connectionSegments([0, 20], [180, 40]), [[[0, 20], [180, 40]]])
    assert.deepEqual(connectionSegments(places.krakow.coordinates, places.leipzig.coordinates),
      [[places.krakow.coordinates, places.leipzig.coordinates]])
    assert.deepEqual(playbackBounds(range(-50, 50), range(-10, 10), 'period'), range(-10, 10))
    assert.deepEqual(playbackBounds(range(-50, 50), range(10), 'cumulative'), range(-50, 10))
    assert.equal(playbackBounds(range(-50, 50), range(10), 'period'), null)
    const atlas = useAtlas.getState
    atlas().setDomain(range(-150, 125))
    atlas().setCenturies(true)
    atlas().togglePlayback()
    for (const dates of [range(-150, -101), range(-100, -1), range(1, 100), range(101, 125)]) {
      const frame = atlas().playback
      assert.deepEqual([frameStart(frame, true), frame.year], dates)
      atlas().advancePlayback()
    }
    assert.equal(atlas().playback.playing, false)
    atlas().seekPlayback(0)
    assert.equal(atlas().playback.year, 0)
    atlas().reset()
    assert.equal(atlas().centuries, false)
    useAtlas.getState().setDomain(range(-2, 2))
    useAtlas.getState().togglePlayback()
    assert.deepEqual(useAtlas.getState().playback, { start: -1, end: 2, year: -1, playing: true })
    for (let step = 0; step < 3; step++) useAtlas.getState().advancePlayback()
    assert.equal(useAtlas.getState().playback.year, 2)
    assert.equal(useAtlas.getState().playback.playing, false)
    useAtlas.getState().togglePlayback()
    assert.equal(useAtlas.getState().playback.year, -1)
    useAtlas.getState().setSelection(range(-1, 2))
    const manualView = useAtlas.getState()
    useAtlas.getState().seekPlayback(-50)
    assert.deepEqual(useAtlas.getState().playback, { start: 0, end: 2, year: 0, playing: false })
    useAtlas.getState().setPlaybackSpeed(2)
    useAtlas.getState().togglePlayback()
    useAtlas.getState().advancePlayback()
    assert.equal(useAtlas.getState().playback.year, 1)
    useAtlas.getState().seekPlayback(50)
    assert.deepEqual(useAtlas.getState().playback, { start: 0, end: 2, year: 2, playing: false })
    useAtlas.getState().stopPlayback()
    for (const key of ['domain', 'selection', 'mode', 'filters', 'selectedId', 'selectedPlace', 'mapRequest']) {
      assert.equal(useAtlas.getState()[key], manualView[key], key + ' survives seeking and stopping')
    }
    assert.equal(useAtlas.getState().playbackSpeed, 2)
    useAtlas.getState().setSelection(range(1))
    useAtlas.getState().seekPlayback(1)
    assert.equal(useAtlas.getState().playback, null)
    useAtlas.getState().reset()
    assert.equal(useAtlas.getState().playbackSpeed, 1)
    const validSource = source => Boolean(source.title.trim()) && new URL(source.url).protocol === 'https:'
    const verifyImage = (image, id) => {
      assert.ok(image.alt.trim() && validSource(image.source), 'Image needs alt text and a source: ' + id)
      assert.ok(existsSync(new URL('../dist/' + image.src, import.meta.url)), 'Packaged image missing: ' + id)
    }
    for (const [id, portrait] of Object.entries(portraits)) {
      assert.ok(ids.has(id), 'Portrait references an unknown record: ' + id)
      verifyImage(portrait, id)
      if (portrait.license) assert.equal(new URL(portrait.license).protocol, 'https:', id)
    }
    for (const [id, place] of Object.entries(places)) {
      assert.equal(place.coordinates.length, 2, id)
      const [longitude, latitude] = place.coordinates
      assert.ok(Math.abs(longitude) <= 180 && Math.abs(latitude) <= 90, id)
      assert.ok(validSource(place.source), id)
    }
    for (const record of entities) {
      assert.ok(record.name && record.context && record.dates.length && record.sources.length, record.id)
      assert.ok(record.sources.every(validSource), record.id)
      const labels = [record.name, record.context, ...(record.aliases ?? []), ...record.branches,
        record.subtitle, record.significance, record.attributionNote, ...record.sources.map(source => source.title)]
      for (const label of labels.filter(label => label !== undefined)) {
        assert.ok(label && label === label.trim() && !label.includes('\uFFFD'), 'Invalid catalogue text: ' + record.id)
      }
      if (record.image) verifyImage(record.image, record.id)
      for (const dates of [...record.dates.map(date => date.range), ...record.places.flatMap(place => place.date ? [place.date] : [])]) {
        const [start, end] = dates
        assert.ok(Number.isInteger(start) && Number.isInteger(end) &&
          start >= extent[0] && end <= extent[1] && start <= end, record.id)
      }
      for (const date of record.dates) {
        if (date.source) assert.ok(validSource(date.source), 'Invalid date source: ' + record.id)
      }
      for (const assertion of record.places) {
        assert.ok(places[assertion.place], record.id)
        if (assertion.source) assert.ok(validSource(assertion.source), 'Invalid place source: ' + record.id)
      }
    }
    for (const link of relationships) {
      assert.ok(ids.has(link.from) && ids.has(link.to) && validSource(link.source), link.from + ' → ' + link.to)
    }
    console.log(`Catalogue verified (${entities.length} records, ${Object.keys(places).length} places, ${relationships.length} relationships).`)
  } finally {
    await vite.close()
  }
}

async function startServer({ port, atlasPort }) {
  const child = spawn(process.execPath, ['scripts/serve.mjs'], {
    env: { ...process.env, ATLAS_HOST: '127.0.0.1', PORT: port, ATLAS_PORT: atlasPort },
    stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true,
  })
  const serverUrl = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out waiting for the production server')), 10000)
    child.on('error', error => { clearTimeout(timer); reject(error) })
    child.on('exit', code => { clearTimeout(timer); reject(new Error(`Production server exited with code ${code}`)) })
    child.stdout.on('data', chunk => {
      const match = /http:\/\/127\.0\.0\.1:\d+/.exec(chunk.toString())
      if (match) { clearTimeout(timer); resolve(match[0]) }
    })
  })
  try {
    return { child, url: await serverUrl }
  } catch (error) {
    child.kill()
    throw error
  }
}

async function verifyHttp(url) {
  const home = await fetch(url)
  assert.equal(home.status, 200)
  assert.match(await home.text(), /<title>Matlas/)
  assert.match(home.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.equal(home.headers.get('x-content-type-options'), 'nosniff')
  const health = await fetch(url + '/healthz')
  assert.equal(await health.text(), 'ok')
  assert.equal((await fetch(url + '/land.geojson', { method: 'HEAD' })).headers.get('content-type'), 'application/geo+json')
  assert.equal((await fetch(url + '/matlas.png', { method: 'HEAD' })).headers.get('content-type'), 'image/png')
  assert.equal((await fetch(url + '/package.json')).status, 404)
  assert.equal((await fetch(url + '/.env')).status, 404)
  assert.equal((await fetch(url + '/.git/HEAD')).status, 404)
  assert.equal((await fetch(url + '/%2e%2e%5cpackage.json')).status, 404)
  assert.equal((await fetch(url + '/', { method: 'POST' })).status, 405)
  console.log('Production server, local assets, health route, and request restrictions verified.')
}

function verifyReleaseChecks() {
  assert.equal(checkContent('public/.env.production', ''), 'Sensitive filename')
  assert.equal(checkContent('dist/app.js', 'ghp_' + 'X'.repeat(36)), 'GitHub token')
  assert.equal(checkContent('dist/app.js', '-----BEGIN ' + 'OPENSSH PRIVATE KEY-----'), 'Private key')
  assert.equal(checkContent('dist/app.js', 'https://example.invalid'), undefined)
}

async function verifyImport(entities, normalize) {
  const statement = (id, rank = 'normal') => ({ id: 'Q101$' + id, rank, value: { id }, references: [{ hash: 'fixture' }] })
  const knownTeacher = statement('Q202')
  const proposals = reviewRelationships([{
    id: 'Q101', provenance: { revision: 42, redirectedFrom: ['Q100'] },
    statements: {
      studentOf: [knownTeacher, statement('Q303'), statement('Q404'), statement('Q202', 'deprecated'), statement('Q101')],
      employer: [statement('Q303')],
    },
  }], [
    { id: 'learner', kind: 'person', wikidataId: 'Q100' },
    { id: 'teacher', kind: 'person', wikidataId: 'Q202' },
    { id: 'school', kind: 'institution', wikidataId: 'Q303' },
  ], [{ from: 'learner', to: 'school', type: 'worked at' }])
  assert.deepEqual(proposals.map(({ status }) => status), ['existing', 'review', 'incompatible', 'unresolved', 'deprecated', 'incompatible'])
  assert.deepEqual(proposals[1], { type: 'student of', field: 'studentOf', status: 'review',
    fromQid: 'Q101', toQid: 'Q202', from: 'learner', to: 'teacher', sourceRevision: 42, statement: knownTeacher })
  const category = await discoverCategory('Category:Fixture mathematicians', 2, 'maintainer@example.invalid', async url => {
    const request = new URL(url)
    assert.equal(request.hostname, 'en.wikipedia.org')
    assert.equal(request.searchParams.get('generator'), 'categorymembers')
    assert.equal(request.searchParams.get('gcmnamespace'), '0')
    assert.equal(request.searchParams.get('ppprop'), 'wikibase_item')
    if (!request.searchParams.has('gcmcontinue')) {
      assert.equal(request.searchParams.get('gcmlimit'), '2')
      return Response.json({
        query: { pages: [{ pageid: 20, title: 'Linked candidate', pageprops: { wikibase_item: 'Q9038' } }] },
        continue: { continue: 'gcmcontinue||', gcmcontinue: 'first-page' },
      })
    }
    assert.equal(request.searchParams.get('gcmlimit'), '1')
    assert.equal(request.searchParams.get('gcmcontinue'), 'first-page')
    return Response.json({
      query: { pages: [{ pageid: 21, title: 'Article without an item' }] },
      continue: { continue: 'gcmcontinue||', gcmcontinue: 'next-page' },
    })
  })
  assert.deepEqual(category.pages, [
    { pageId: 20, title: 'Linked candidate', wikidataId: 'Q9038' },
    { pageId: 21, title: 'Article without an item', wikidataId: null },
  ])
  assert.equal(category.continuation.gcmcontinue, 'next-page')
  const resumed = await discoverCategory(category.category, 1, 'maintainer@example.invalid', async url => {
    assert.equal(new URL(url).searchParams.get('gcmcontinue'), 'next-page')
    return Response.json({ query: { pages: [{ pageid: 22, title: 'Redirected article', pageprops: { wikibase_item: 'Q999999' } }] } })
  }, category)
  assert.deepEqual(resumed.pages.slice(0, 2), category.pages)
  assert.equal(resumed.continuation, undefined)
  assert.deepEqual(await discoverCategory(category.category, 1, undefined, () => {
    throw new Error('An exhausted category should not request Wikipedia again')
  }, resumed), resumed)
  await assert.rejects(() => discoverCategory('Category:Fixture mathematicians', 51, 'maintainer@example.invalid'), /limit/)
  const claims = {
    P569: [{ id: 'Q9038$test', rank: 'normal', mainsnak: {
      snaktype: 'value', datavalue: { value: { time: '+0780-00-00T00:00:00Z', precision: 9 } },
    }, references: [{ hash: 'test-reference' }] }],
  }
  const fixture = {
    id: 'Q9038', labels: { en: { value: 'Al-Khwarizmi' } },
    aliases: { en: [{ value: 'Al Khwarizmi' }, { value: 'New alias' }] },
    claims, lastrevid: 123, sitelinks: { enwiki: { title: 'Al-Khwarizmi redirect' } },
  }
  const fetcher = async (url, options) => {
    const request = new URL(url)
    assert.equal(request.searchParams.get('maxlag'), '5')
    assert.match(options.headers['User-Agent'], /^Matlas/)
    if (request.hostname === 'www.wikidata.org') {
      assert.equal(request.searchParams.get('ids'), 'Q9038|Q999999|Q561478')
      return Response.json({
        redirects: [{ from: 'Q999999', to: 'Q9038' }],
        entities: { Q9038: fixture, Q561478: { id: 'Q561478', lastrevid: 321 } },
      })
    }
    assert.equal(request.hostname, 'en.wikipedia.org')
    assert.equal(request.searchParams.get('titles'), 'Al-Khwarizmi redirect')
    if (!request.searchParams.has('continue')) {
      return Response.json({
        query: { redirects: [{ from: 'Al-Khwarizmi redirect', to: 'Al-Khwarizmi' }], pages: [] },
        continue: { continue: '||', rvcontinue: 'fixture' },
      })
    }
    assert.equal(request.searchParams.get('rvcontinue'), 'fixture')
    return Response.json({ query: { pages: [{ title: 'Al-Khwarizmi', revisions: [{ revid: 456 }] }] } })
  }
  const inputs = ['Q9038', 'Q9038', 'Q999999', 'Q561478']
  const staged = async () => reviewCandidates(await fetchCandidates(inputs, 'maintainer@example.invalid', fetcher), entities, normalize)
  const source = new URL('../src/catalog.ts', import.meta.url)
  const before = await readFile(source)
  const candidate = await staged()
  assert.deepEqual(await staged(), candidate)
  assert.deepEqual(await readFile(source), before)
  assert.equal(candidate.length, 2)
  assert.equal(candidate[0].provenance.revision, 123)
  assert.deepEqual(candidate[0].provenance.redirectedFrom, ['Q999999'])
  assert.equal(candidate[0].provenance.article.url, 'https://en.wikipedia.org/wiki/Special:PermanentLink/456')
  assert.equal(candidate[0].catalogueMatches[0].current.id, 'al-khwarizmi')
  assert.deepEqual(candidate[0].catalogueMatches[0].possibleNewNames, ['New alias'])
  assert.equal(candidate[1].provenance.article.status, 'no-sitelink')
  assert.equal(candidate[1].catalogueMatches[0].reason, 'wikidata-id')
  const manual = { ...resumed, category: 'Category:Second fixture', pages: [resumed.pages[2], {
    pageId: 23, title: 'Exact item', wikidataId: 'Q561478',
  }] }
  const coverage = measureCoverage([resumed, manual], candidate)
  assert.deepEqual({
    inventoried: coverage.inventoried, matched: coverage.matched, unlinked: coverage.unlinked, percent: coverage.percent,
  }, { inventoried: 3, matched: 1, unlinked: 1, percent: 33.3 })
  assert.equal(coverage.categories[1].matched, 1)
  const polish = await discoverCategory('Category:Polscy matematycy', 2, 'maintainer@example.invalid', async url => {
    const request = new URL(url)
    assert.equal(request.hostname, 'pl.wikipedia.org')
    assert.equal(request.searchParams.get('prop'), 'pageprops|revisions')
    return Response.json({ query: { pages: [
      { pageid: 20, title: 'Ten sam matematyk', pageprops: { wikibase_item: 'Q9038' }, revisions: [{ revid: 101 }] },
      { pageid: 21, title: 'Artykuł bez identyfikatora', revisions: [{ revid: 102 }] },
    ] } })
  }, undefined, 'pl')
  assert.equal(polish.edition, 'pl')
  assert.equal(polish.pages[0].article.url, 'https://pl.wikipedia.org/wiki/Special:PermanentLink/101')
  const multilingualCoverage = measureCoverage([resumed, manual, polish], candidate)
  assert.equal(multilingualCoverage.inventoried, 4)
  assert.equal(multilingualCoverage.unlinked, 2)
  assert.equal(multilingualCoverage.matched, 1)
  const listSource = await discoverList('List of fixture mathematicians', 'en', 'maintainer@example.invalid', async url => {
    const request = new URL(url)
    assert.equal(request.hostname, 'en.wikipedia.org')
    assert.equal(request.searchParams.get('oldid'), '29')
    assert.equal(request.searchParams.get('page'), null)
    return Response.json({ parse: {
      title: 'List of fixture mathematicians', revid: 29, wikitext: [
        'Other text citing [[An unrelated place]].', '{{Wdtable row/person3|qid=Q561478}}',
        '{{Wdtable row/person3|flag=fixture|qid=Q999999}}', '{{Wdtable row/person3|qid=Q561478}}',
      ].join('\n'),
    } })
  }, 29)
  assert.equal(listSource.url, 'https://en.wikipedia.org/wiki/Special:PermanentLink/29')
  assert.equal(listSource.rowCount, 3)
  assert.deepEqual(listSource.pages, [{ wikidataId: 'Q561478' }, { wikidataId: 'Q999999' }])
  await assert.rejects(() => discoverList('List of fixture mathematicians', 'en', 'maintainer@example.invalid', async () =>
    Response.json({ parse: { title: 'Another list', revid: 29, wikitext: '{{Wdtable row/person3|qid=Q561478}}' } }), 29), /different Wikipedia title/)
  await assert.rejects(() => discoverList('List of fixture mathematicians', 'en', 'maintainer@example.invalid', async () =>
    Response.json({ parse: { title: 'List of fixture mathematicians', revid: 29, wikitext: '{{Wdtable row/person3|qid=missing}}' } })), /valid Wikidata ID/)
  const occupationSource = await discoverOccupation('Q170790', 'Q36', 2, 'maintainer@example.invalid', async url => {
    const request = new URL(url)
    assert.equal(request.hostname, 'www.wikidata.org')
    assert.equal(request.searchParams.get('srsearch'), 'haswbstatement:P31=Q5 haswbstatement:P106=Q170790 haswbstatement:P27=Q36')
    assert.equal(request.searchParams.get('srlimit'), '2')
    return Response.json({ query: { search: [{ title: 'Q561478' }, { title: 'Q200' }] } })
  })
  const combined = measureCoverage([resumed, manual, polish, listSource, occupationSource], candidate)
  assert.equal(combined.inventoried, 5)
  assert.equal(combined.matched, 1)
  assert.equal(combined.lists[0].revision, 29)
  assert.equal(combined.lists[0].inventoried, 2)
  assert.equal(combined.occupations[0].matched, 1)
  const groupedIds = Array.from({ length: 26 }, (_, index) => 'Q' + (index + 200))
  const requests = []
  const grouped = await fetchCandidates(groupedIds, 'maintainer@example.invalid', async url => {
    const request = new URL(url)
    if (request.hostname === 'www.wikidata.org') {
      const ids = request.searchParams.get('ids').split('|')
      requests.push(ids.length)
      return Response.json({ entities: Object.fromEntries(ids.map(id => [id, {
        id, sitelinks: { enwiki: { title: id } },
      }])) })
    }
    const titles = request.searchParams.get('titles').split('|')
    requests.push(titles.length)
    return Response.json({ query: { pages: titles.map(title => ({ title, missing: true })) } })
  })
  assert.equal(grouped.length, groupedIds.length)
  assert.ok(grouped.every(item => item.provenance.article.status === 'missing-revision'))
  assert.deepEqual(requests, [25, 1, 25, 1])
  assert.equal(candidate[0].statements.birthDate[0].value.precision, 9)
  assert.equal(candidate[0].statements.birthDate[0].references[0].hash, 'test-reference')
  await assert.rejects(() => fetchCandidates(['certainly-not-an-id'], 'maintainer@example.invalid'), /item IDs/)
  console.log('Wikimedia requests, article revisions and catalogue matches verified with repeatable fixtures.')
}

async function verifyBrowser(url) {
  const channel = process.env.ATLAS_BROWSER_CHANNEL ??
    (process.platform === 'win32' && !existsSync(chromium.executablePath()) ? 'msedge' : undefined)
  const browser = await chromium.launch({
    channel, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  const externalRequests = new Set()
  page.on('request', request => {
    const target = new URL(request.url())
    if (['http:', 'https:'].includes(target.protocol) && target.origin !== new URL(url).origin) {
      externalRequests.add(target.origin)
    }
  })
  page.on('pageerror', error => errors.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400 && new URL(response.url()).pathname !== '/favicon.ico') {
      errors.push(response.status() + ' ' + response.url())
    }
  })
  page.on('console', message => {
    if (message.type() === 'error' && !message.text().includes('favicon.ico')) errors.push(message.text())
  })
  const checkSelected = name => expect(page.getByRole('complementary', { name: 'Selected record' })
    .getByRole('heading', { name, exact: true })).toBeVisible()
  const search = page.getByRole('combobox', { name: 'Search the atlas' })
  const dateRange = page.locator('.timeline-name > span')
  const map = page.getByRole('region', { name: 'World map' })
  const figures = page.getByRole('region', { name: 'Featured figures' })
  const snapshot = name => page.screenshot({ path: fileURLToPath(new URL(name + '.png', artifacts)) })
  async function searchFor(query, label) {
    await search.fill(query)
    await page.getByRole('option', { name: new RegExp(label, 'i') }).first().click()
    await checkSelected(label)
  }
  try {
    await page.goto(url)
    const explore = page.getByRole('button', { name: 'Explore', exact: true })
    const dates = page.locator('.date-line')
    for (const [width, height] of [[844, 390], [320, 640], [390, 844], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      await expect(map.locator('.globe-site').first()).toBeVisible({ timeout: 15000 })
      await expect(map.locator('.map-callout, .map-hover, .map-featured')).toHaveCount(0)
      await expect(page.locator('.details, .timeline')).not.toBeVisible()
      await expect(dates).toBeInViewport()
      await expect(dates).toHaveCSS('font-family', /DM Sans/)
      await search.focus()
      await expect(search).toHaveAttribute('aria-expanded', 'false')
      await search.blur()
      await expect.poll(() => map.evaluate(node => node.clientWidth)).toBe(width)
      // Visible sites span most of the home hemisphere after a viewport resize.
      await expect.poll(() => map.locator('.globe-site').evaluateAll(nodes => {
        const xs = nodes.map(node => node.getBoundingClientRect().x)
        return Math.max(...xs) - Math.min(...xs)
      })).toBeGreaterThan(Math.min(width, height) * 0.5)
      await snapshot('opening-' + width)
      const beforeTools = await map.locator('.globe-site').first().getAttribute('style')
      await explore.click()
      await snapshot('tools-' + width)
      await page.getByLabel('Object type').selectOption('person')
      await expect(page.locator('.enter-atlas span')).toHaveText('1')
      await page.getByRole('button', { name: 'Clear filters' }).click()
      await expect(page.getByLabel('Object type')).toHaveValue('')
      await page.getByRole('button', { name: 'Places and records' }).click()
      await expect(page.getByText('No mapped location', { exact: true })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(explore).toBeFocused()
      await expect(map.locator('.globe-site').first()).toHaveAttribute('style', beforeTools)
      const grouped = map.locator('.globe-site[data-group=true]').first()
      const spacing = await map.locator('.globe-site').evaluateAll(nodes => {
        const boxes = nodes.map(node => node.getBoundingClientRect())
        return boxes.every((a, i) => a.width >= 24 && boxes.every((b, j) =>
          i === j || Math.hypot(a.x - b.x, a.y - b.y) >= 34))
      })
      assert.ok(spacing)
      await grouped.click()
      await expect(map.locator('.map-choices-scroll button')).toHaveCount(Number(await grouped.innerText()))
      await snapshot('chooser-' + width)
      await page.keyboard.press('Escape')
      await expect(grouped).toBeFocused()
      if (width === 844) continue
      const people = map.locator('.people-mode')
      await people.click()
      const counts = map.locator('.people-count')
      await expect(counts.first()).toBeVisible()
      await snapshot('density-' + width)
      const count = Number(await counts.first().getAttribute('data-count'))
      const singleton = map.locator('.people-count[data-count="1"]').first()
      await expect(singleton.locator('.person-avatar')).toBeVisible()
      await expect(singleton).toHaveAccessibleName(/.+ near .+/)
      const groupCount = map.locator('.people-count:not([data-count="1"])').first()
      await expect(groupCount).toHaveText(/^\d+$/)
      await counts.first().click()
      await expect(map.locator('.people-count-help')).toContainText('Each area counts a person once')
      await expect(map.locator('.map-choices-scroll button')).toHaveCount(count)
      await map.getByRole('button', { name: 'Close nearby records' }).press('Escape')
      await expect(counts.first()).toBeFocused()
      await people.click()
      const site = grouped
      await site.press('Enter')
      await map.locator('.map-choices-scroll button').first().press('Enter')
      await expect(page.locator('.details')).toBeVisible()
      const read = page.getByRole('button', { name: 'Read full record' })
      await expect(read).toBeInViewport()
      await expect(page.locator('.sources')).toBeHidden()
      await expect(map.locator('.site-ring')).toBeVisible()
      await expect(map.locator('.site-ring')).toHaveCSS('border-top-color', 'rgb(255, 195, 107)')
      await expect(page.locator('.details')).toHaveCSS('animation-name', 'none')
      const box = await page.locator('.preview').boundingBox()
      assert.ok(box && box.height < height * 0.45)
      await snapshot('site-' + width)
      await read.press('Enter')
      await expect(page.locator('.sources a').first()).toBeVisible()
      const story = await page.locator('.details').boundingBox()
      assert.ok(story && story.width <= width && story.height <= height)
      if (width >= 941) assert.ok(story.width > box.width)
      await snapshot('story-' + width)
      await page.getByRole('button', { name: 'Show summary' }).click()
      await expect(read).toHaveAttribute('aria-expanded', 'false')
      await expect(page.locator('.site-ring')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.locator('.details')).toHaveCount(0)
      await expect(site).toBeFocused()
      await page.locator('.quick-play').click()
      await expect(page.locator('.quick-play')).toHaveAccessibleName('Pause timeline')
      await dates.click()
      await expect(page.locator('.timeline')).toBeVisible()
      await expect(page.locator('.timeline')).toHaveCSS('animation-name', 'none')
      await snapshot('globe-timeline-' + width)
      await expect(page.getByRole('button', { name: 'Close timeline' })).toBeInViewport()
      await page.getByRole('button', { name: 'Stop timeline' }).click()
      const steps = page.getByLabel('Playback steps')
      await steps.selectOption('century')
      const centurySeek = page.getByRole('slider', { name: 'Seek playback year' })
      await centurySeek.press('End')
      await expect(page.locator('.playback-clock')).toHaveText('2001\u20132025 CE')
      await centurySeek.press('ArrowLeft')
      await expect(page.locator('.playback-clock')).toHaveText('1901\u20132000 CE')
      await snapshot('century-' + width)
      const chartBox = await page.locator('.timeline').boundingBox()
      const creditBox = await map.locator('.map-credit').boundingBox()
      assert.ok(chartBox && creditBox && chartBox.y + chartBox.height <= creditBox.y)
      await page.getByRole('button', { name: 'Close timeline' }).click()
      await people.click()
      const bubbles = map.locator('.person-arrival')
      await expect(bubbles.first()).toBeVisible()
      await expect(bubbles.first().locator('.person-avatar')).toBeVisible()
      await expect(bubbles.first().locator('span').last()).toHaveText(/\S+/)
      assert.ok(await bubbles.count() <= 4)
      assert.ok(await bubbles.evaluateAll(nodes => nodes.every(node => {
        const { left, right } = node.getBoundingClientRect()
        return left >= 0 && right <= window.innerWidth
      })))
      await expect(bubbles.locator('img').first()).toBeVisible()
      await expect.poll(() => bubbles.locator('img').first().evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
      const group = map.getByRole('button', { name: /arrived this step/ }).first()
      await group.press('Enter')
      await expect(map.locator('.map-choices-scroll button').first()).toContainText('Arrived this step')
      await page.keyboard.press('Escape')
      await expect(group).toBeFocused()
      await snapshot('arrivals-' + width)
      if (width !== 1440) await people.click()
      await dates.click()
      if (width === 1440) {
        await page.emulateMedia({ reducedMotion: 'no-preference' })
        await centurySeek.press('ArrowLeft')
        await page.getByRole('button', { name: 'Play timeline' }).click()
        await expect(bubbles.first()).toHaveCSS('animation-name', 'arrival')
        await expect(bubbles.first()).toHaveCSS('animation-duration', '0.32s')
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.getByRole('button', { name: 'Close timeline' }).click()
        await expect(dates).toContainText('1901\u20132000 CE')
        await expect(bubbles.first()).toHaveAttribute('data-playing', 'true')
        await expect(bubbles.first()).toHaveCSS('animation-name', 'none')
        await page.locator('.quick-play').click()
        await expect(page.locator('.quick-play')).toHaveAccessibleName('Resume timeline')
        await expect(bubbles.first()).toHaveAttribute('data-playing', 'false')
        await people.click()
        await dates.click()
      }
      await steps.selectOption('continuous')
      const selectDates = page.getByRole('button', { name: 'Select dates' })
      await selectDates.press('Enter')
      const periods = page.getByRole('group', { name: 'Historical periods' })
      await expect(periods.getByRole('button')).toHaveCount(8)
      const medieval = periods.getByRole('button', { name: /Medieval era/ })
      await expect(medieval).toBeInViewport()
      await snapshot('periods-' + width)
      await medieval.press('Enter')
      await expect(page.getByLabel('Time chart')).toBeFocused()
      await expect(page.locator('.history-selection')).toHaveText('500–1399 CE')
      await selectDates.click()
      await expect(medieval).toHaveAttribute('aria-pressed', 'true')
      await periods.getByRole('button', { name: /All periods/ }).click()
      await expect(page.locator('.history-selection')).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(dates).toBeFocused()
    }

    for (const [width, height] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      await expect(map.locator('.globe-site').first()).toBeVisible({ timeout: 15000 })
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await searchFor('emmy noether', 'Emmy Noether')
      await searchFor('al jabr', 'The Compendious Book on Calculation')
      const ring = map.locator('.site-ring')
      await expect.poll(async () => {
        const [site, frame] = await Promise.all([ring.boundingBox(), map.boundingBox()])
        return site && frame ? Math.hypot(
          site.x + site.width / 2 - frame.x - frame.width / 2,
          site.y + site.height / 2 - frame.y - frame.height / 2,
        ) : Infinity
      }).toBeLessThan(3)

      await searchFor('emmy noether', 'Emmy Noether')
      await searchFor('shushu jiuzhang', 'Mathematical Treatise in Nine Sections')
      await expect(ring).toHaveCount(0)
      const sitePositions = () => map.locator('.globe-site').evaluateAll(sites => sites.map(site => site.getAttribute('style')))
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const stoppedPositions = await sitePositions()
      assert.ok(stoppedPositions.length)
      // Sample after the previous camera transition would have finished.
      await page.waitForTimeout(700)
      assert.deepEqual(await sitePositions(), stoppedPositions)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.reload()
    }

    await explore.click()
    await page.getByRole('button', { name: 'Flat map' }).click()
    await expect(page.getByRole('button', { name: 'Return to globe' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(search).toBeFocused()
    await expect(page.locator('.search-box')).toHaveCSS('outline-width', '2px')
    await expect(search).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Tab')
    await expect(page.getByRole('combobox', { name: 'Mathematical branch' })).toBeFocused()
    await expect(search).toHaveAttribute('aria-expanded', 'false')
    await page.keyboard.press('Control+k')
    await page.keyboard.type('al jabr')
    await expect(page.getByRole('option', { name: /The Compendious Book on Calculation/i })).toContainText('Baghdad')
    await page.keyboard.press('ArrowDown')
    await expect(page.getByRole('option', { name: /The Compendious Book on Calculation/i })).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')
    const bookHeading = page.getByRole('heading', { name: 'The Compendious Book on Calculation', exact: true })
    await expect(bookHeading).toBeFocused()
    await expect(bookHeading).toHaveCSS('outline-offset', '2px')
    await page.keyboard.press('Tab')
    const imageCredit = page.locator('.detail-image a').first()
    await expect(imageCredit).toBeFocused()
    await expect(imageCredit).toHaveCSS('outline-offset', '0px')
    for (let step = 0; step < 12 && !(await page.locator('.sources a:focus').count()); step++) {
      await page.keyboard.press('Tab')
    }
    await expect(page.locator('.sources a').first()).toBeFocused()
    await page.getByRole('button', { name: 'Close record' }).press('Enter')
    await expect(search).toBeFocused()
    await page.reload()
    await explore.click()
    await page.getByRole('button', { name: 'Flat map' }).click()
    await page.getByRole('button', { name: /^\d+ events near/ }).first().press('Space')
    await expect(page.locator('.timeline-overflow .map-choices-scroll button').first()).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('complementary', { name: 'Selected record' }).getByRole('heading', { level: 2 })).toBeFocused()
    await page.getByRole('button', { name: 'Close record' }).press('Enter')
    const chartControl = page.getByLabel('Time chart')
    await expect(chartControl).toBeFocused()
    await expect(chartControl).toHaveCSS('outline-offset', '-2px')
    await page.reload()
    await explore.click()
    await page.getByRole('button', { name: 'Flat map' }).click()
    await expect(page.getByRole('heading', { name: 'Matlas', exact: true })).toBeVisible()
    await checkSelected('Al-Khwarizmi')
    await expect(map.locator('.maplibregl-canvas')).toBeVisible()
    await expect(map.locator('.cluster-glyph').first()).toBeVisible({ timeout: 15000 })
    await expect(map.getByRole('button', { name: /Al-Khwarizmi.*Baghdad/ })).toBeVisible()
    await expect(map.locator('.map-featured').first()).toBeVisible()
    await expect(map.locator('.map-callout .map-significance')).toHaveText('Systematic algebra')
    const bubbles = map.getByRole('button', { name: 'Significance bubbles' })
    await bubbles.click()
    await expect(bubbles).toHaveAttribute('aria-pressed', 'false')
    await expect(map.locator('.map-significance')).toHaveCount(0)
    await bubbles.click()
    await expect(page.getByRole('heading', { name: 'Why it matters' })).toBeVisible()
    await expect(figures.getByRole('button', { name: /Al-Khwarizmi/ })).toHaveAttribute('aria-current', 'true')
    await expect(page.locator('.details-body')).toHaveCSS('animation-duration', '0s')
    await snapshot('matlas-desktop')
    const checkIndex = async layout => {
      const input = page.getByRole('combobox', { name: 'Search the atlas' })
      await input.fill('izabela abramowicz')
      await input.press('Enter')
      const preview = page.getByRole('dialog', { name: 'Izabela Abramowicz' })
      await expect(preview).toContainText('1889 - 1973')
      await expect(preview.getByRole('link', { name: /MacTutor/ })).toHaveAttribute('href', /Biographies\/Abramowicz_Izabela\/$/)
      await snapshot('source-' + layout)
      await preview.getByRole('button').click()
      await expect(input).toBeFocused()
      await input.fill('')
      await input.press('Escape')
    }
    await checkIndex('desktop')

    const seek = page.getByRole('slider', { name: 'Seek playback year' })
    const speed = page.getByRole('combobox', { name: 'Playback speed' })
    await expect(speed).toHaveValue('1')
    await speed.selectOption('2')
    await page.getByRole('button', { name: 'Play timeline' }).click()
    await expect(map.locator('.map-featured')).toHaveCount(0)
    const playbackYear = page.getByLabel('Playback year', { exact: true })
    await expect(playbackYear).not.toHaveText('3200 BCE')
    await page.getByRole('button', { name: 'Pause timeline' }).click()
    await expect(page.getByRole('button', { name: 'Play timeline' })).toBeVisible()
    await seek.press('End')
    await expect(seek).toBeFocused()
    await expect(seek).toHaveAttribute('aria-valuetext', '2025 CE')
    await expect(playbackYear).toHaveText('2025 CE')
    await expect(page.getByRole('button', { name: 'Replay timeline' })).toBeVisible()
    await expect(map.locator('.map-featured').first()).toBeVisible()
    await seek.press('Home')
    await seek.press('ArrowRight')
    await expect(playbackYear).toHaveText('3199 BCE')
    await expect(map.locator('.map-featured')).toHaveCount(0)
    await checkSelected('Al-Khwarizmi')
    await expect(dateRange).toHaveText('3200 BCE – 2025 CE')
    await page.getByRole('button', { name: 'Stop timeline' }).click()
    await expect(playbackYear).toHaveText('3200 BCE')
    await expect(page.locator('.playback-cursor')).toHaveCount(0)
    await expect(speed).toHaveValue('2')
    await expect(map.locator('.map-featured').first()).toBeVisible()

    await map.getByRole('button', { name: 'Map layers' }).click()
    await page.getByRole('radio', { name: 'Modern borders' }).check()
    await expect(page.getByRole('radio', { name: 'Modern borders' })).toBeChecked()
    await map.getByRole('button', { name: 'Map layers' }).click()
    const clusters = map.locator('.cluster-glyph')
    const clusterPositions = () => clusters.evaluateAll(items => items.map(item => item.getAttribute('style')).join('|'))
    const initialClusters = await clusterPositions()
    const firstCluster = await clusters.first().boundingBox()
    assert.ok(firstCluster)
    await clusters.first().press('Enter')
    await expect.poll(async () => {
      return (await map.locator('.map-choices').count()) > 0 || await clusterPositions() !== initialClusters
    }).toBe(true)
    await figures.getByRole('button', { name: /Emmy Noether/ }).click()
    await checkSelected('Emmy Noether')
    await expect(page.getByRole('img', { name: /Photograph of Emmy Noether/ })).toBeVisible()
    await expect(figures.getByRole('button', { name: /Emmy Noether/ })).toHaveAttribute('aria-current', 'true')
    await figures.getByRole('button', { name: /Maryam Mirzakhani/ }).click()
    await checkSelected('Maryam Mirzakhani')
    await expect.poll(() => page.getByRole('img', { name: /Maryam Mirzakhani at the 2014/ })
      .evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    await expect(page.getByRole('link', { name: 'License' })).toHaveAttribute('href', 'https://creativecommons.org/licenses/by-sa/3.0/')

    for (const [query, name, alt, credit] of [
      ['gauss', 'Carl Friedrich Gauss', /Oil portrait of Carl Friedrich Gauss/, /Christian Albrecht Jensen/],
      ['bernhard riemann', 'Bernhard Riemann', /Black-and-white portrait of Bernhard Riemann/, /Smithsonian Libraries/],
    ]) {
      await searchFor(query, name)
      const image = page.getByRole('img', { name: alt })
      await expect(image).toBeVisible()
      await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0)
      await expect(page.getByRole('link', { name: credit })).toHaveAttribute('href', /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/)
    }

    await searchFor('du bois', 'Du Bois’s statistical charts')
    const atlantaEvidence = page.getByRole('link', { name: 'Creation of the charts · Library of Congress' })
    await page.getByRole('button', { name: /^Paris/ }).click()
    await expect(atlantaEvidence).toHaveCount(0)
    await page.getByRole('button', { name: /^Atlanta/ }).click()
    await expect(page.getByRole('button', { name: /^Atlanta/ })).toHaveAttribute('aria-current', 'true')
    await expect(page.getByRole('button', { name: /^Paris/ })).not.toHaveAttribute('aria-current', 'true')
    await expect(atlantaEvidence).toBeVisible()
    await expect(atlantaEvidence).toHaveAttribute('href', 'https://blogs.loc.gov/picturethis/2020/04/african-americans-at-the-turn-of-the-20th-century-a-graphic-visualization/')
    await expect(page.getByRole('link', { name: 'The Paris Exposition charts · Library of Congress' })).toHaveCount(1)
    await page.getByRole('button', { name: /^Paris/ }).click()
    await expect(atlantaEvidence).toHaveCount(0)

    await searchFor('al jabr', 'The Compendious Book on Calculation')
    await expect(page.locator('.notation .katex')).toBeVisible()
    await page.getByRole('button', { name: /Al-Khwarizmi written by/ }).click()
    await checkSelected('Al-Khwarizmi')

    await searchFor('kazimierz zorawski', 'Kazimierz Żorawski')
    const connections = page.getByRole('button', { name: 'Show related places on map' })
    const initialConnections = await connections.getAttribute('aria-pressed')
    await connections.press('Enter')
    await expect(connections).toHaveAttribute('aria-pressed', initialConnections === 'true' ? 'false' : 'true')
    await connections.press('Enter')
    const relationshipSource = page.getByRole('link', { name: /Oberwolfach Reports/ })
    await expect(relationshipSource).toBeVisible()
    await page.getByRole('button', { name: /Sophus Lie teacher/ }).press('Enter')
    await checkSelected('Sophus Lie')
    await expect(relationshipSource).toBeVisible()
    await expect(page.getByRole('button', { name: /Kazimierz Żorawski student/ })).toBeVisible()

    await page.getByRole('button', { name: 'Zoom in timeline' }).click()
    await expect(dateRange).not.toHaveText('3200 BCE – 2025 CE')
    const beforePan = await dateRange.innerText()
    await page.getByRole('button', { name: 'Pan timeline later' }).click()
    await expect(dateRange).not.toHaveText(beforePan)
    await page.getByRole('button', { name: 'Full timeline' }).click()
    await expect(dateRange).toHaveText('3200 BCE – 2025 CE')

    const chart = await page.getByLabel('Time chart').boundingBox()
    assert.ok(chart)
    const startX = chart.x + chart.width * .42
    const trackY = chart.y + 113
    await page.mouse.move(startX, trackY)
    await page.mouse.wheel(0, -350)
    await expect(dateRange).not.toHaveText('3200 BCE – 2025 CE')
    const wheelRange = await dateRange.innerText()
    await page.mouse.down()
    await page.mouse.move(chart.x + chart.width * .60, trackY, { steps: 10 })
    await page.mouse.up()
    await expect(dateRange).not.toHaveText(wheelRange)
    await page.getByRole('button', { name: 'Full timeline' }).click()
    await page.getByRole('button', { name: 'Select dates' }).click()
    await page.mouse.move(chart.x + chart.width * .27, trackY)
    await page.mouse.down()
    await page.mouse.move(chart.x + chart.width * .44, trackY, { steps: 8 })
    await page.mouse.up()
    await expect(page.getByRole('combobox', { name: 'Historical period' })).toHaveValue('custom')
    await expect(page.locator('.selection-band')).toBeVisible()

    await page.getByRole('combobox', { name: 'Historical period' }).selectOption('modern')
    await expect(dateRange).toHaveText('1900–2025 CE')
    await page.getByRole('button', { name: 'Select dates' }).press('Enter')
    await expect(page.getByRole('textbox', { name: 'From' })).toBeFocused()
    await page.getByRole('textbox', { name: 'From' }).fill('0')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('alert')).toContainText('3200 BCE')
    await page.getByRole('textbox', { name: 'From' }).fill('-1700')
    await page.getByRole('textbox', { name: 'To' }).fill('-1600')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: '1700–1600 BCE' })).toBeVisible()
    await expect(page.getByLabel('Time chart')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.locator('.timeline-item:focus')).toHaveCount(1)
    await expect(page.locator('.timeline-item:focus .timeline-hit')).toHaveCSS('stroke', 'rgb(220, 255, 167)')
    await page.keyboard.press('Enter')
    const datedProfile = page.getByRole('complementary', { name: 'Selected record' })
    await expect(datedProfile.getByRole('heading', { level: 2 })).toBeFocused()
    await expect(datedProfile.locator('.sources a').first()).toBeVisible()
    await page.getByRole('button', { name: 'Full timeline' }).click()
    const earlyRecord = page.getByRole('button', { name: /Early Mesopotamian numerals/ })
    await expect(earlyRecord).toHaveCount(0)
    await page.getByRole('combobox', { name: 'Timeline display mode' }).selectOption('cumulative')
    await expect(earlyRecord).toBeVisible()

    await page.getByRole('button', { name: 'Reset view' }).click()
    await page.getByRole('combobox', { name: 'Mathematical branch' }).selectOption('Topology')
    await page.getByRole('combobox', { name: 'Object type' }).selectOption('person')
    await expect(figures.getByRole('button')).toHaveCount(1)
    await expect(figures.getByRole('button', { name: /Maryam Mirzakhani/ })).toBeVisible()
    await page.getByRole('button', { name: 'Select dates' }).press('Enter')
    await page.getByRole('textbox', { name: 'From' }).fill('1900')
    await page.getByRole('textbox', { name: 'To' }).fill('1900')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: '1900 CE', exact: true })).toBeVisible()
    await page.locator('.timeline-item[aria-label="Henri Poincaré"]').click()
    await checkSelected('Henri Poincaré')
    await expect(map.getByRole('button', { name: /Henri Poincaré.*Paris/ })).toBeVisible({ timeout: 8000 })

    await page.getByRole('button', { name: 'Close record' }).click()
    await expect(page.getByRole('complementary', { name: 'Selected record' })).toHaveCount(0)
    await expect.poll(async () => {
      const canvas = await map.locator('.maplibregl-canvas').boundingBox()
      await page.mouse.move(canvas.x + canvas.width / 2, canvas.y + canvas.height / 2)
      return map.locator('.map-hover').textContent({ timeout: 500 }).catch(() => '')
    }).toBe('Henri Poincaré')
    await page.mouse.down()
    await page.mouse.up()
    await checkSelected('Henri Poincaré')

    await page.setViewportSize({ width: 390, height: 844 })
    await page.reload()
    await explore.click()
    await page.getByRole('button', { name: 'Flat map' }).click()
    await checkSelected('Al-Khwarizmi')
    await expect(map.locator('.cluster-glyph').first()).toBeVisible({ timeout: 15000 })
    await expect(figures.getByRole('button', { name: /Al-Khwarizmi/ })).toBeVisible()
    await expect(map.getByRole('link', { name: 'View profile' })).toHaveAttribute('href', '#selected-profile')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true)
    await snapshot('matlas-mobile')
    await checkIndex('mobile')
    await searchFor('emmy noether', 'Emmy Noether')
    await expect(page.getByRole('heading', { name: 'Emmy Noether', exact: true })).toBeInViewport()
    await page.getByRole('button', { name: 'Reset view' }).click()
    await seek.scrollIntoViewIfNeeded()
    const slider = await seek.boundingBox()
    assert.ok(slider)
    const touch = await page.context().newCDPSession(page)
    const touchPoint = { x: slider.x + slider.width * 0.6, y: slider.y + slider.height / 2 }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touchPoint] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.locator('.playback-cursor-tip')).toBeVisible()
    await expect(playbackYear).not.toHaveText('3200 BCE')
    await expect(page.getByRole('button', { name: 'Play timeline' })).toBeVisible()
    await page.setViewportSize({ width: 320, height: 800 })
    const legend = await map.locator('.map-legend').boundingBox()
    const credit = await map.getByRole('link', { name: 'Natural Earth' }).boundingBox()
    assert.ok(legend && credit && legend.y + legend.height <= credit.y, 'Map attribution clears the legend at 320 CSS px')
    await searchFor('al jabr', 'The Compendious Book on Calculation')
    await expect(page.getByRole('heading', { name: 'The Compendious Book on Calculation', exact: true })).toBeInViewport()
    await expect(page.locator('.detail-image figcaption a').first()).toBeVisible()
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await snapshot('matlas-320-profile')
    const plotOffset = () => page.getByLabel('Time chart').evaluate(chart =>
      chart.getBoundingClientRect().top - chart.closest('section').getBoundingClientRect().top)
    const beforeFilter = await plotOffset()
    await page.getByRole('combobox', { name: 'Historical period' }).selectOption('modern')
    await expect(page.locator('.history-selection')).toBeVisible()
    assert.equal(await plotOffset(), beforeFilter)
    await seek.press('End')
    await expect(page.getByRole('button', { name: 'Stop timeline' })).toBeEnabled()
    assert.equal(await plotOffset(), beforeFilter)
    await seek.scrollIntoViewIfNeeded()
    await snapshot('matlas-320-timeline')
    assert.deepEqual([...externalRequests], [], 'The browser requested no remote resources during exploration')
    assert.deepEqual(errors, [], 'Browser emitted no errors')
    await verifyPlacesFallback(url, channel)
    console.log(`Desktop and mobile browser checks passed (${browser.version()}).`)
  } catch (error) {
    await snapshot('matlas-test-failure').catch(() => undefined)
    throw error
  } finally {
    await browser.close()
  }
}

async function verifyPlacesFallback(url, channel) {
  const browser = await chromium.launch({ channel, headless: true, args: ['--disable-webgl'] })
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const list = page.getByRole('region', { name: 'Places and records' })
    const profile = page.getByRole('complementary', { name: 'Selected record' })
    const group = name => list.getByText(name, { exact: true }).and(list.locator('summary'))
    const applyDates = async year => {
      await page.getByRole('button', { name: 'Select dates' }).press('Enter')
      await page.getByRole('textbox', { name: 'From' }).fill(year)
      await page.keyboard.press('Enter')
      await expect(page.getByLabel('Time chart')).toBeFocused()
    }

    await page.goto(url)
    await expect(list).toBeVisible()
    await expect(page.locator('.maplibregl-canvas, .map-tools')).toHaveCount(0)
    await expect(profile.getByRole('button', { name: 'Show related places on map' })).toHaveCount(0)
    await applyDates('825')
    await group('Baghdad').press('Enter')
    await page.keyboard.press('Tab')
    const firstRecord = list.getByRole('button', { name: /^Al-Khwarizmi/ })
    await expect(firstRecord).toBeFocused()
    await expect(firstRecord).toHaveCSS('outline-offset', '1px')
    await page.keyboard.press('Enter')
    await expect(profile.getByRole('heading', { name: 'Al-Khwarizmi', exact: true })).toBeFocused()
    await expect(profile.locator('.detail-meta')).toContainText('Baghdad')
    await expect(profile.locator('.sources a').first()).toBeVisible()
    await expect(page.getByRole('button', { name: '825 CE', exact: true })).toBeVisible()
    await profile.getByRole('button', { name: 'Close record' }).press('Enter')
    await expect(firstRecord).toBeFocused()

    await applyDates('-1650')
    await expect(group('Baghdad')).toHaveCount(0)
    await group('Luxor (Thebes)').tap()
    await list.getByRole('button', { name: /Ahmes.*Approximate region/ }).tap()
    await expect(profile.getByRole('heading', { name: 'Ahmes', exact: true })).toBeFocused()
    await expect(profile.locator('.detail-meta')).toContainText('(approx.)')

    await applyDates('263')
    await group('No mapped location').tap()
    await list.getByRole('button', { name: /^Liu Hui’s Nine Chapters commentary/ }).tap()
    await expect(profile.getByRole('heading', { name: 'Liu Hui’s Nine Chapters commentary', exact: true })).toBeFocused()
    await expect(profile.locator('.sources a').first()).toBeVisible()
    await page.setViewportSize({ width: 320, height: 800 })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

    await page.getByRole('combobox', { name: 'Mathematical branch' }).selectOption('Probability')
    await expect(list.getByRole('status')).toHaveText('No records match these filters.')

    await page.getByRole('combobox', { name: 'Historical period' }).selectOption('modern')
    await page.getByRole('slider', { name: 'Seek playback year' }).press('End')
    await expect(page.getByRole('button', { name: 'Stop timeline' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const zoomButtons = page.locator('.timeline-zoom button')
    await expect(zoomButtons).toHaveCount(4)
    for (const button of await zoomButtons.all()) {
      const bounds = await button.boundingBox()
      assert.ok(bounds && bounds.width >= 24 && bounds.height >= 24, 'Timeline control is at least 24 by 24 CSS pixels')
    }

    const dateRange = page.locator('.timeline-name > span')
    const beforeZoom = await dateRange.innerText()
    await page.getByRole('button', { name: 'Zoom in timeline' }).tap()
    await expect(dateRange).not.toHaveText(beforeZoom)
    await expect(page.getByRole('combobox', { name: 'Historical period' })).toHaveValue('modern')
    await page.getByRole('button', { name: 'Reset view' }).tap()
    await expect(page.getByRole('combobox', { name: 'Mathematical branch' })).toHaveValue('')
    await expect(page.getByRole('combobox', { name: 'Historical period' })).toHaveValue('')
    await expect(dateRange).toHaveText('3200 BCE – 2025 CE')
    const catalogueJourneys = [
      ['p. c. mahalanobis', 'Prasanta Chandra Mahalanobis', '1905', 'https://insaindia.res.in/BM/BM5_7901.pdf', 'Kolkata (Calcutta)', 'Kolkata'],
      ['indian statistical institute', 'Indian Statistical Institute', '1931', 'https://www.isical.ac.in/static/about/timeline', 'Kolkata (Calcutta)', 'Kolkata'],
      ['sankhya', 'Sankhyā: The Indian Journal of Statistics', '1933', 'https://www.nature.com/articles/132998a0', 'Kolkata (Calcutta)', 'Kolkata'],
      ['florence nightingale', 'Florence Nightingale', '1853', 'https://mathshistory.st-andrews.ac.uk/Biographies/Nightingale/', 'London', 'London'],
      ['eduardo de habich', 'Edward Jan Habich', '1876', 'https://www.cip.org.pe/publicaciones/revista-digital/revista-digital-ingenieria-nacional-edicion-07.pdf#page=7', 'Lima', 'Lima'],
      ['martynas pocobutas', 'Marcin Poczobutt-Odlanicki', '1766', 'https://www.vle.lt/straipsnis/martynas-pocobutas/', 'Vilnius (Wilno)', 'Vilnius'],
      ['mieczyslaw lazarski', 'Mieczysław Łazarski', '1887', 'https://www.ipsb.nina.gov.pl/a/biografia/mieczyslaw-lazarski', 'Lwów (Lviv)', 'Lviv'],
      ['raghunath dhondo karve', 'Raghunath Dhondo Karve', '1921', 'https://vishwakosh.marathi.gov.in/16852/', 'Pune (Poona)', 'Pune'],
      ['hieronim martynowski', 'Hieronim Martynowski', '1859', 'https://jbc.bj.uj.edu.pl/Content/582051/0257_NDIGCZAS026703_79756154.pdf#page=3', 'Liège', 'Liège'],
      ['witold milewski', 'Witold Milewski', '1850', 'https://www.ipsb.nina.gov.pl/a/biografia/franciszek-witold-milewski', 'Poznań', 'Poznań'],
      ['mark kac', 'Mark Kac', '1939', 'https://mathshistory.st-andrews.ac.uk/Biographies/Kac/', 'Ithaca', 'Ithaca'],
      ['zofia krygowska', 'Anna Zofia Krygowska', '1958', 'https://mathshistory.st-andrews.ac.uk/Biographies/Krygowska_Zofia/', 'Kraków', 'Kraków'],
      ['sammy eilenberg', 'Samuel Eilenberg', '1947', 'https://mathshistory.st-andrews.ac.uk/Biographies/Eilenberg/', 'New York City', 'New York City'],
      ['alfred teitelbaum', 'Alfred Tarski', '1942', 'https://mathshistory.st-andrews.ac.uk/Biographies/Tarski/', 'Berkeley, California', 'Berkeley'],
      ['izabella laba', 'Izabella Łaba', '2014', 'https://personal.math.ubc.ca/~ilaba/activities/', 'Seoul', 'Seoul'],
      ['edyta szymanska', 'Edyta Szymańska', '1999', 'https://wmi.amu.edu.pl/wydzial/historia/biogramy/edyta-szymanska', 'Poznań', 'Poznań'],
      ['jerzy los', 'Jerzy Łoś', '1952', 'https://mathshistory.st-andrews.ac.uk/Biographies/Los/', 'Toruń', 'Toruń'],
      ['edward szpilrajn', 'Edward Marczewski', '1945', 'https://mathshistory.st-andrews.ac.uk/Biographies/Marczewski/', 'Wrocław (Breslau)', 'Wrocław'],
      ['hospital administration', 'Notes on the Health of the British Army', '1858', 'https://wellcomecollection.org/works/jxwtskzc', 'London', 'London'],
    ]
    for (const [query, name, year, source, place, coordinateTitle] of catalogueJourneys) {
      const search = page.getByRole('combobox', { name: 'Search the atlas' })
      const heading = profile.getByRole('heading', { name, exact: true })
      await search.fill(query)
      const optionName = name === 'Florence Nightingale' ? /^Florence Nightingale Person/ : new RegExp('^' + name)
      await page.getByRole('option', { name: optionName }).click()
      await expect(heading).toBeInViewport()
      await applyDates(year)
      const timelineEntry = page.getByLabel('Time chart').getByRole('button', { name, exact: true })
      await timelineEntry.press('Enter')
      await expect(heading).toBeFocused()
      const record = list.getByRole('button', { name: new RegExp('^' + name) })
      if (!(await record.isVisible())) await group(place).tap()
      await record.tap()
      await expect(record).toHaveAttribute('aria-current', 'true')
      await expect(profile.locator('.detail-meta')).toContainText(place)
      await expect(profile.locator('.sources a[href="' + source + '"]')).toBeVisible()
      await expect(profile.getByRole('link', { name: 'GeoNames · ' + coordinateTitle })).toBeVisible()
    }
    await expect(list.getByRole('button', { name: /^Florence Nightingale/ })).toHaveCount(0)
    await page.screenshot({ path: fileURLToPath(new URL('matlas-nightingale-320.png', artifacts)) })
    await profile.getByRole('button', { name: /Florence Nightingale written by/ }).press('Enter')
    await expect(profile.getByRole('heading', { name: 'Florence Nightingale', exact: true })).toBeVisible()
    await page.getByRole('combobox', { name: 'Search the atlas' }).fill('takebe')
    await page.getByRole('option', { name: /^Takebe Katahiro/ }).tap()
    await profile.getByRole('button', { name: /Seki Takakazu teacher/ }).tap()
    await expect(profile.getByRole('heading', { name: 'Seki Takakazu', exact: true })).toBeVisible()
    await expect(profile.getByRole('button', { name: /Takebe Katahiro student/ })).toBeVisible()
    await expect(profile.locator('.sources a[href$="/Biographies/Takebe/"]')).toBeVisible()
    for (const [query, name, year, source, place = 'No mapped location'] of [
      ['shushu jiuzhang', 'Mathematical Treatise in Nine Sections', '1247', '/Biographies/Qin_Jiushao/'],
      ['takebe', 'Takebe Katahiro', '1722', '/Biographies/Takebe/'],
      ['seki kowa', 'Seki Takakazu', '1674', '/Biographies/Seki/'],
      ['ajima naonobu', 'Ajima Naonobu', '1780', '/Biographies/Ajima/'],
      ['yasuaki aida', 'Aida Yasuaki', '1769', '/Biographies/Aida/', 'Tokyo (Edo)'],
      ['asutosh mookerjee', 'Ashutosh Mukherjee', '1887', 'asutoshmemorial.org/timeline/', 'Kolkata (Calcutta)'],
      ['ganesh prasad', 'Ganesh Prasad', '1924', 'indianmathsoc.org/pdf/Ganesh-Prasad.pdf', 'Kolkata (Calcutta)'],
      ['mythily ramaswamy', 'Mythily Ramaswamy', '2018', '/integrability2018/title-and-abstract', 'Bengaluru'],
      ['vrushali bokil', 'Vrushali Bokil', '2006', '/directory/vrushali-a-bokil', 'Corvallis'],
      ['fujita sadasuke', 'Fujita Sadasuke', '1789', '/math/e/s1/c5.html'],
      ['aloka chakravarty', 'Aloka Chakravarty', '2020', 'ViewPresentation.cfm?file=301209.pdf'],
      ['r. p. paranjpe', 'R. P. Paranjpye', '1902', '/pdf/Paranjapye.pdf', 'Pune (Poona)'],
      ['v. ramaswami aiyar', 'V. Ramaswamy Aiyer', '1894', '/Extras/Founding_Indian_Math_Soc/', 'Bengaluru'],
      ['samuel dickstein', 'Samuel Dickstein', '1919', '/Biographies/Dickstein/', 'Warsaw'],
      ['jakob rosanes', 'Jakob Rosanes', '1876', '/Biographies/Rosanes/', 'Wrocław (Breslau)'],
      ['kazimierz zorawski', 'Kazimierz Żorawski', '1895', '/Biographies/Zorawski/', 'Kraków'],
      ['teofil zebrawski', 'Teofil Żebrawski', '1873', '/article/view/SHS.16.009.6152'],
      ['baruch solomon lowenstein', 'Baruch Solomon Löwenstein', '1863', '/articles/10149'],
      ['plato', 'Plato', '-380', '/Biographies/Plato/', 'Athens'],
      ['ramachandra rao', 'R. Ramachandra Rao', '1907', '/Extras/Founding_Indian_Math_Soc/'],
      ['krystyna kuperberg', 'Krystyna Kuperberg', '1994', '/1994/140-3/p07'],
      ['agnieszka malinowska', 'Agnieszka B. Malinowska', '2015', '/book/10.1007/978-3-319-14756-7'],
      ['adam kochanski', 'Adam Adamandy Kochański', '1685', '/abs/1106.1808v1'],
    ]) {
      await page.getByRole('combobox', { name: 'Search the atlas' }).fill(query)
      const heading = profile.getByRole('heading', { name, exact: true })
      await page.getByRole('option', { name: new RegExp('^' + name) }).click()
      await expect(heading).toBeInViewport()
      await applyDates(year)
      await page.getByLabel('Time chart').getByRole('button', { name, exact: true }).press('Enter')
      await expect(heading).toBeFocused()
      const record = list.getByRole('button', { name: new RegExp('^' + name) })
      if (!(await record.isVisible())) await group(place).tap()
      await record.tap()
      await expect(record).toHaveAttribute('aria-current', 'true')
      await expect(profile.locator('.sources a[href$="' + source + '"]')).toBeVisible()
    }
    const search = page.getByRole('combobox', { name: 'Search the atlas' })
    await search.fill('Q1064506')
    await search.press('Enter')
    await expect(profile.getByRole('heading', { name: 'Charles Galton Darwin', exact: true })).toBeVisible()
    await expect(profile).toContainText('was an English physicist')
    await expect(profile.getByRole('img', { name: /Bain News Service/ })).toBeVisible()
    await expect(profile.getByRole('link', { name: /Wikipedia contributors/ }))
      .toHaveAttribute('href', /^https:\/\/en\.wikipedia\.org\/wiki\/Special:PermanentLink\/\d+$/)

    await verifyDownload(page, search, profile)
    assert.deepEqual(errors, [], 'WebGL fallback emitted no page errors')
    console.log('Keyboard and simulated touch place browsing passed with WebGL disabled.')
  } finally {
    await browser.close()
  }
}

async function verifyDownload(page, search, profile) {
  const root = await mkdtemp(fileURLToPath(new URL('pipeline-', artifacts)))
  const id = 'Q999999999'
  const name = 'Collected Test Person'
  const excerpt = 'A new biography.'
  const claim = value => ({ rank: 'normal', mainsnak: { snaktype: 'value', datavalue: { value } } })
  const year = value => ({
    ...claim({ time: '+' + value + '-00-00T00:00:00Z', precision: 9, before: 0, after: 0,
      calendarmodel: 'http://www.wikidata.org/entity/Q1985786' }),
    references: [{ snaks: { P248: [{}] } }],
  })
  const item = {
    id, lastrevid: 321, labels: { en: { value: name } }, sitelinks: { enwiki: { title: name } },
    claims: { P31: [claim({ id: 'Q5' })], P106: [claim({ id: 'Q170790' })], P569: [year(1900)], P570: [year(1970)] },
  }
  const fetcher = async request => {
    const url = new URL(request)
    if (url.hostname === 'upload.wikimedia.org') {
      return new Response(await readFile(new URL('../dist/matlas.png', import.meta.url)), {
        headers: { 'content-type': 'image/png' },
      })
    }
    const params = url.searchParams
    if (params.get('list') === 'search') return Response.json({ query: {
      search: params.get('srsearch').includes('P106') ? [{ title: id }] : [],
    } })
    if (params.get('action') === 'wbgetentities') return Response.json({ entities: { [id]: item } })
    if (params.get('prop') === 'revisions') return Response.json({ query: { pages: [{ title: name, revisions: [{ revid: 123 }] }] } })
    assert.equal(url.hostname, 'en.wikipedia.org')
    return Response.json({ query: { pages: [{
      ns: 0, lastrevid: 123, pageprops: { wikibase_item: id }, extract: excerpt, pageimage: 'Example.png',
      thumbnail: { source: 'https://upload.wikimedia.org/wikipedia/commons/thumb/Example.png' },
    }] } })
  }
  let server
  try {
    server = await launchAtlas({ directory: root + '/site', collection: root + '/people', open: false })
    await page.goto('http://127.0.0.1:' + server.address().port)
    await expect(search).toBeVisible()
    await run(root, { seed: root, discover: true, limit: 1 }, fetcher)
    await search.fill(id)
    await page.getByRole('option', { name: new RegExp(name) }).click()
    await expect(profile).toContainText(excerpt)
    await expect(profile).toContainText('1900–1970 CE')
    await expect(profile.getByRole('link', { name: /Wikimedia Commons/ }))
      .toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:Example.png')
    await expect.poll(() => profile.locator('img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    await expect(page.getByLabel('Time chart').getByRole('button', { name, exact: true })).toBeAttached()
    console.log('Fresh download reached search, profile, timeline and image without a rebuild.')
  } finally {
    server?.close()
    await rm(root, { recursive: true, force: true, maxRetries: 3 })
  }
}

async function verifyEngine(url, engine) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const map = page.getByRole('region', { name: 'World map' })
    const places = page.getByRole('region', { name: 'Places and records' })
    const profile = page.getByRole('complementary', { name: 'Selected record' })
    const search = page.getByRole('combobox', { name: 'Search the atlas' })
    const dateRange = page.locator('.timeline-name > span')
    await page.goto(url)
    const mapAvailable = await Promise.any([
      expect(map.locator('.globe-site').first()).toBeVisible({ timeout: 15000 }).then(() => true),
      expect(places).toBeVisible({ timeout: 15000 }).then(() => false),
    ])

    if (mapAvailable) {
      await page.getByRole('button', { name: 'Explore', exact: true }).click()
      await page.getByRole('button', { name: 'Flat map' }).click()
    }
    await search.fill('al jabr')
    await search.press('ArrowDown')
    await search.press('Enter')
    await expect(profile.getByRole('heading', { name: 'The Compendious Book on Calculation', exact: true })).toBeFocused()
    await expect(profile.locator('.sources a').first()).toBeVisible()
    const beforeZoom = await dateRange.innerText()
    await page.getByRole('button', { name: 'Zoom in timeline' }).click()
    await expect(dateRange).not.toHaveText(beforeZoom)

    await page.setViewportSize({ width: 320, height: 800 })
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        return type.startsWith('webgl') || type === 'experimental-webgl' ? null : getContext.call(this, type, ...options)
      }
    })
    await page.reload()
    await expect(places).toBeVisible()
    await page.getByRole('button', { name: 'Select dates' }).press('Enter')
    await expect(page.getByRole('textbox', { name: 'From' })).toBeFocused()
    await page.keyboard.type('825')
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Time chart')).toBeFocused()
    await places.getByText('Baghdad', { exact: true }).press('Enter')
    const record = places.getByRole('button', { name: /^Al-Khwarizmi/ })
    await record.press('Enter')
    await expect(profile.getByRole('heading', { name: 'Al-Khwarizmi', exact: true })).toBeFocused()
    await expect(profile.locator('.sources a').first()).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    assert.deepEqual(errors, [], `${engine.name()} emitted no page errors`)
    console.log(`${engine.name()} ${browser.version()}: search, timeline zoom, and place-to-profile passed (${mapAvailable ? 'map rendered by default' : 'fallback shown by default'}).`)
  } finally {
    await browser.close()
  }
}

await verifyCatalogue()
verifyReleaseChecks()
const { child, url } = await startServer({ port: '0' })
try {
  assert.notEqual(new URL(url).port, '4173', 'The server uses a host-provided PORT')
  await verifyHttp(url)
  await verifyBrowser(url)
  if (process.argv.includes('--cross-browser')) {
    const results = await Promise.allSettled([firefox, webkit].map(engine => verifyEngine(url, engine)))
    const failures = results.flatMap(result => result.status === 'rejected' ? [result.reason] : [])
    if (failures.length) throw new AggregateError(failures, 'Additional browser smoke checks failed')
  }
} finally {
  const exited = once(child, 'exit')
  child.kill()
  await exited
}

const override = await startServer({ port: 'invalid', atlasPort: '0' })
try {
  assert.equal(await (await fetch(override.url + '/healthz')).text(), 'ok')
} finally {
  const exited = once(override.child, 'exit')
  override.child.kill()
  await exited
}

