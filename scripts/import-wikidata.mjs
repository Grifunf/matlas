import { setTimeout as delay } from 'node:timers/promises'
import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const endpoint = 'https://www.wikidata.org/w/api.php'
const suggestedItems = ['Q9038', 'Q8747']
const fields = {
  P31: 'instanceOf', P569: 'birthDate', P570: 'deathDate', P19: 'birthplace', P20: 'deathPlace',
  P625: 'coordinates', P937: 'workLocation', P69: 'educatedAt', P108: 'employer',
  P101: 'fieldOfWork', P577: 'publicationDate', P50: 'author', P571: 'inception',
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
    title: item.labels?.en?.value ?? item.id,
    description: item.descriptions?.en?.value,
    aliases: item.aliases?.en?.map(alias => alias.value) ?? [],
    statements,
    provenance: {
      wikidata: 'https://www.wikidata.org/wiki/' + item.id,
      revision: item.lastrevid,
      wikipedia: item.sitelinks?.enwiki?.url,
    },
  }
}

export async function fetchCandidates(ids, contact, fetcher = fetch) {
  if (!ids.length || ids.some(id => !/^Q[1-9]\d*$/.test(id))) {
    throw new Error('Provide Wikidata item IDs such as Q9038 and Q8747.')
  }
  if (!contact || !/^[\x20-\x7e]{4,200}$/.test(contact)) {
    throw new Error('Set MATLAS_WIKIMEDIA_CONTACT to an email address or a project contact URL.')
  }
  const unique = [...new Set(ids)]
  const candidates = []
  for (let index = 0; index < unique.length; index += 25) {
    const batch = unique.slice(index, index + 25)
    const query = new URLSearchParams({
      action: 'wbgetentities', ids: batch.join('|'), languages: 'en', sitefilter: 'enwiki',
      props: 'info|labels|descriptions|aliases|claims|sitelinks/urls', format: 'json', maxlag: '5',
    })
    for (let attempt = 0; attempt < 3; attempt++) {
      const response = await fetcher(endpoint + '?' + query, {
        headers: { Accept: 'application/json', 'User-Agent': `Matlas/0.1 (catalogue import; ${contact})` },
        signal: AbortSignal.timeout(20000), redirect: 'error',
      })
      const data = response.ok ? await response.json() : null
      if (response.status === 429 || response.status === 503 || data?.error?.code === 'maxlag') {
        if (attempt === 2) throw new Error('Wikidata is busy. Retry the import later.')
        const header = response.headers.get('Retry-After')
        const seconds = header ? (Number(header) || (Date.parse(header) - Date.now()) / 1000) : 5
        if (seconds > 60) throw new Error('Wikidata asked for a pause of more than a minute. Retry later.')
        await delay((Math.max(1, seconds || 5)) * 1000)
        continue
      }
      if (!data || data.error || !data.entities) {
        throw new Error('Wikidata request failed: ' + (data?.error?.info ?? response.status))
      }
      for (const id of batch) {
        const item = data.entities[id]
        if (!item || Object.hasOwn(item, 'missing')) throw new Error('Wikidata item was not found: ' + id)
        candidates.push(asCandidate(item))
      }
      break
    }
  }
  return candidates
}

async function main() {
  const args = process.argv.slice(2)
  if (args.includes('--help')) {
    console.log('npm run import:wikidata -- [QID ...]\nSet MATLAS_WIKIMEDIA_CONTACT to your Wikimedia API contact.')
    return
  }
  const candidates = await fetchCandidates(args.length ? args : suggestedItems, process.env.MATLAS_WIKIMEDIA_CONTACT)
  const directory = fileURLToPath(new URL('../.artifacts/', import.meta.url))
  const output = resolve(directory, 'wikidata-candidates.json')
  const temporary = resolve(directory, randomUUID() + '.json.tmp')
  await mkdir(directory, { recursive: true })
  try {
    await writeFile(temporary, JSON.stringify({
      license: 'CC0-1.0', fetchedAt: new Date().toISOString(), candidates,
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

