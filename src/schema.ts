export const kinds = {
  person: 'Person', concept: 'Concept', discovery: 'Discovery', theorem: 'Theorem',
  conjecture: 'Conjecture', publication: 'Publication', institution: 'Institution',
  event: 'Historical event', discipline: 'Discipline', location: 'Place', period: 'Period',
} as const

export type Kind = keyof typeof kinds
export type Coordinate = [longitude: number, latitude: number]
export type YearRange = [start: number, end: number]
export type Citation = { title: string; url: string; note?: string }
export type DateAssertion = {
  range: YearRange
  role: 'lifespan' | 'activity' | 'publication' | 'event'
  precision: 'year' | 'circa' | 'range' | 'debated'
  source?: Citation
  note?: string
}
export type Place = { name: string; coordinates: Coordinate; source: Citation }
export type PlaceAssertion = {
  place: string
  role: 'worked' | 'birth' | 'publication' | 'event' | 'region'
  precision: 'city' | 'region' | 'debated'
  date?: YearRange
  note?: string
  source?: Citation
}
export type Entity = {
  id: string
  wikidataId?: string
  name: string
  aliases?: string[]
  kind: Kind
  disciplines: string[]
  branches: string[]
  dates: DateAssertion[]
  places: PlaceAssertion[]
  subtitle?: string
  context: string
  significance?: string
  attributionNote?: string
  notation?: string
  image?: { src: string; alt: string; source: Citation }
  sources: Citation[]
  featured?: boolean
}
export type Relationship = {
  from: string
  to: string
  type: 'influenced by' | 'discovered by' | 'proved by' | 'generalizes' | 'depends on' |
    'collaborated with' | 'studied at' | 'worked at' | 'published in' | 'belongs to' |
    'written by' | 'student of' | 'related to'
  source: Citation
  note?: string
}
export type Era = { id: string; name: string; short: string; range: YearRange; color: string }

export const year = (historical: number) => historical < 0 ? historical + 1 : historical
export const formatYear = (astronomical: number) => astronomical <= 0
  ? `${1 - Math.round(astronomical)} BCE`
  : `${Math.round(astronomical)} CE`

export function formatRange([start, end]: YearRange) {
  if (start === end) return formatYear(start)
  if (start <= 0 && end <= 0) return `${1 - start}–${1 - end} BCE`
  if (start > 0) return `${start}–${end} CE`
  return `${formatYear(start)} – ${formatYear(end)}`
}

export function formatDate(date: DateAssertion) {
  return `${date.precision === 'circa' ? 'c. ' : ''}${formatRange(date.range)}`
}

export const range = (start: number, end = start): YearRange => [year(start), year(end)]
export const overlaps = (a: YearRange, b: YearRange) => a[0] <= b[1] && a[1] >= b[0]
export const extent = range(-3200, 2025)
export const eras: Era[] = [
  { id: 'early', name: 'Early civilizations', short: 'Early civilizations', range: range(-3200, -601), color: '#bba7ff' },
  { id: 'classical', name: 'Classical antiquity', short: 'Classical antiquity', range: range(-600, 499), color: '#80d9eb' },
  { id: 'medieval', name: 'Medieval era', short: 'Medieval', range: range(500, 1399), color: '#b4e39b' },
  { id: 'renaissance', name: 'Renaissance', short: 'Renaissance', range: range(1400, 1599), color: '#fcb99e' },
  { id: 'revolution', name: 'Scientific revolution', short: 'Sci. revolution', range: range(1600, 1749), color: '#bdaaf1' },
  { id: 'industrial', name: '18th & 19th centuries', short: '18th–19th c.', range: range(1750, 1899), color: '#f4a8cc' },
  { id: 'modern', name: 'Modern era', short: 'Modern', range: range(1900, 2025), color: '#a1bdff' },
]

export const disciplines = [{ id: 'mathematics', title: 'Mathematics' }]
export const branches = ['Algebra', 'Analysis', 'Arithmetic', 'Combinatorics', 'Geometry', 'Logic', 'Number theory', 'Probability', 'Topology', 'Trigonometry']
export const markerColor = (kind: Kind) => {
  if (kind === 'person') return '#b8a8ff'
  if (kind === 'publication' || kind === 'event') return '#ffb49f'
  if (kind === 'institution') return '#f9aada'
  return '#85dfeb'
}

