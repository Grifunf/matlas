import sourceIndex from './source-index.json'
import { extent, range, type Entity } from './schema'

export type Collected = {
  q: string
  names: string[]
  fetchedAt: string
  excerpt?: string
  articleRevision?: string
  imageFile?: string
  lifespan?: { start: number; end: number; revision: number }
}

const indexById = new Map<string, typeof sourceIndex>()
for (const row of sourceIndex) {
  if (!row.q || !row.slug) continue
  const rows = indexById.get(row.q)
  if (rows) rows.push(row)
  else indexById.set(row.q, [row])
}

const indexYear = (text: string) => text.endsWith(' BC') ? -parseInt(text, 10) : Number(text)
const validYear = (year: number) => Number.isInteger(year) && year !== 0

export function sourcedPerson(row: Collected): Entity | undefined {
  if (!/^Q[1-9]\d*$/.test(row.q) || !row.names?.[0] || !row.excerpt?.trim() ||
      !row.articleRevision || !/^[1-9]\d*$/.test(row.articleRevision)) return
  const archive = indexById.get(row.q)
  const macTutor = archive?.length === 1 ? archive[0] : undefined
  if (archive && archive.length > 1) return
  const dates = macTutor && /^(\d{1,4}(?: BC)?) - (\d{1,4}(?: BC)?)$/.exec(macTutor.dates)
  const archiveYears = dates ? [indexYear(dates[1]), indexYear(dates[2])] : undefined
  const claims = row.lifespan
  if (claims && (!Number.isSafeInteger(claims.revision) || claims.revision <= 0 ||
      !validYear(claims.start) || !validYear(claims.end))) return
  if (archiveYears && claims && (archiveYears[0] !== claims.start || archiveYears[1] !== claims.end)) return
  const years = archiveYears ?? (claims && [claims.start, claims.end])
  if (!years || !years.every(validYear)) return
  const lifespan = range(years[0], years[1])
  if (lifespan[0] < extent[0] || lifespan[1] > extent[1] || lifespan[0] > lifespan[1]) return
  const datesSource = dates && macTutor && /^[A-Za-z0-9_()-]+$/.test(macTutor.slug)
    ? { title: 'MacTutor biography and lifespan', url: 'https://mathshistory.st-andrews.ac.uk/Biographies/' + macTutor.slug + '/' }
    : claims && { title: 'Wikidata lifespan claims', url: 'https://www.wikidata.org/wiki/Special:PermanentLink/' + claims.revision }
  if (!datesSource) return
  return {
    id: 'wikidata-' + row.q, wikidataId: row.q, name: row.names[0], aliases: row.names.slice(1),
    kind: 'person', disciplines: ['mathematics'], branches: [], places: [],
    dates: [{ role: 'lifespan', range: lifespan, precision: dates ? 'circa' : 'range', source: datesSource }],
    subtitle: 'Source-backed biography',
    context: row.excerpt.trim(),
    attributionNote: 'Shortened plain-text excerpt by Wikipedia contributors, available under CC BY-SA 4.0.',
    sources: [datesSource, {
      title: 'Wikipedia contributors · source revision',
      url: 'https://en.wikipedia.org/wiki/Special:PermanentLink/' + row.articleRevision,
    }, {
      title: 'CC BY-SA 4.0 for the Wikipedia excerpt', url: 'https://creativecommons.org/licenses/by-sa/4.0/',
    }],
  }
}
