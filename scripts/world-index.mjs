import { readFile, writeFile, rename, rm, mkdir } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

export async function save(path, data) {
  const temp = path + '.' + randomUUID()
  try {
    await writeFile(temp, JSON.stringify(data) + '\n')
    await rename(temp, path)
  } finally {
    await rm(temp, { force: true })
  }
}

export async function discover() {
  const output = {}
  for (const [key, pattern] of Object.entries({
    archive: '?person wdt:P1563 ?value',
    occupation: '?person wdt:P106 wd:Q170790 ; wdt:P31 wd:Q5 . BIND(?person AS ?value)',
  })) {
    const url = new URL('https://query.wikidata.org/sparql')
    url.searchParams.set('format', 'json')
    url.searchParams.set('query', 'SELECT DISTINCT ?person ?value WHERE { ' + pattern + ' }')
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Matlas/0.1 (https://github.com/Grifunf/matlas)' },
      signal: AbortSignal.timeout(90000), redirect: 'error',
    })
    if (!response.ok) throw new Error(key + ' query returned ' + response.status)
    output[key] = (await response.json()).results.bindings.map(row => {
      const id = /^https?:\/\/www.wikidata.org\/entity\/(Q[1-9]\d*)$/.exec(row.person.value)?.[1]
      if (!id || !row.value.value) throw new Error('Invalid discovery row')
      return key === 'archive' ? [id, row.value.value] : id
    })
    if (!output[key].length) throw new Error('Empty ' + key)
    console.log(key, output[key].length)
    await delay(1500)
  }
  await mkdir('.artifacts', { recursive: true })
  const path = '.artifacts/world.json'
  const previous = await readFile(path, 'utf8').catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (previous) for (const key of Object.keys(output)) {
    if (output[key].length < JSON.parse(previous)[key].length * 0.9) throw new Error('Review drop in ' + key)
  }
  await save(path, { fetchedAt: new Date().toISOString(), ...output })
}

import { fetchCandidates, requestJson } from './import-wikidata.mjs'

export async function optional(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')) }
  catch (error) {
    if (error.code !== 'ENOENT') throw error
    return fallback
  }
}

export async function advance(rounds, fetcher = fetch, root = '.artifacts/world') {
  const contact = process.env.MATLAS_WIKIMEDIA_CONTACT || 'https://github.com/Grifunf/matlas'
  await mkdir(root, { recursive: true })
  for (let n = 0; n < rounds; n++) {
    for (const [source, srsearch] of Object.entries({
      archive: 'haswbstatement:P1563',
      occupation: 'haswbstatement:P31=Q5 haswbstatement:P106=Q170790',
    })) {
      const path = root + '/' + source + '.json'
      const state = await optional(path, { offset: 0 })
      if (state.offset === null) continue
      const offset = state.offset
      if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('Bad search offset')
      const data = await requestJson('https://www.wikidata.org/w/api.php', {
        action: 'query', list: 'search', srsearch, srnamespace: '0', srlimit: '25',
        sroffset: String(offset), srprop: '', formatversion: '2',
      }, contact, fetcher)
      const ids = data.query.search.map(item => item.title)
      const next = data.continue?.sroffset ?? null
      if (next !== null && (!Number.isSafeInteger(next) || next <= offset || !ids.length)) throw new Error('Bad continuation')
      const candidates = ids.length ? await fetchCandidates(ids, contact, fetcher) : []
      await save(root + '/' + source + '-' + offset + '.json', {
        srsearch, ids, candidates, fetchedAt: new Date().toISOString(), next,
      })
      await save(path, { offset: next })
      console.log(source, offset, candidates.length)
      await delay(1200)
    }
  }
}
