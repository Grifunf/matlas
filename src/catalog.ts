import { mac, person, work } from './catalog-builders'
import { people } from './people'
import { reviewedPeople } from './people-reviewed'
import { polishCohortPeople } from './people-polish-cohort'
import { wikimediaCohortPeople } from './people-wikimedia-cohort'
import rawPlaces from './places.json'
import { extent, overlaps, range, type Entity, type Kind, type Place, type Relationship, type YearRange } from './schema'
import { manuscript, works } from './works'
import collectionIndex from './collection-index.json'
import { sourcedPerson, type Collected } from './source-people'

export const places: Record<string, Place> = Object.fromEntries(
  Object.entries(rawPlaces).map(([id, { name, coordinates: [longitude, latitude], source }]) =>
    [id, { name, coordinates: [longitude, latitude], source }]),
)
export const initialId = 'al-khwarizmi'
const scholarSource = mac('Biographies/Al-Khwarizmi', 'Al-Khwarizmi')
const mahalanobisMemoir = {
  title: 'C. R. Rao, biographical memoir · Indian National Science Academy',
  url: 'https://insaindia.res.in/BM/BM5_7901.pdf',
}
const scholar: Entity = {
  id: initialId, name: 'Al-Khwarizmi', aliases: ['Muḥammad ibn Mūsā al-Khwārizmī', 'Algoritmi'],
  kind: 'person', disciplines: ['mathematics'], branches: ['Algebra', 'Arithmetic', 'Trigonometry'],
  dates: [{ role: 'lifespan', range: range(780, 850), precision: 'circa', source: scholarSource }],
  places: [{ place: 'baghdad', role: 'worked', date: range(813, 833), precision: 'city', source: scholarSource,
    note: 'Baghdad represents his scholarly work under Abbasid patronage.' }],
  subtitle: 'Mathematician of the Abbasid era',
  context: 'Working in Abbasid Baghdad, Al-Khwarizmi wrote on arithmetic, algebra, astronomy and geography. His treatise on equation solving gave systematic methods for reducing linear and quadratic problems.',
  significance: 'Algebra takes its name from al-jabr in the title of his treatise. A Latin form of his name gave rise to the word algorithm.',
  attributionNote: 'His birthplace and the dates of his life are uncertain.',
  notation: 'x^2 + 10x = 39',
  image: { src: 'al-jabr.jpg', alt: 'A later Arabic manuscript of Al-Khwarizmi’s algebra', source: manuscript },
  sources: [scholarSource, mac('HistTopics/Arabic_mathematics', 'Arabic mathematics')],
  featured: true,
}

const ancientRegions = new Set(['ahmes', 'thales', 'aryabhata', 'madhava'])
// These crosswalks match the cited MacTutor biography and the person's lifespan.
const legacyWikidataIds: Record<string, string> = {
  aryabhata: 'Q11359', brahmagupta: 'Q202943', 'abu-al-wafa': 'Q298439',
  'omar-khayyam': 'Q35900', tartaglia: 'Q201543', descartes: 'Q9191',
  pascal: 'Q1290', newton: 'Q935', leibniz: 'Q9047', hilbert: 'Q41585',
  godel: 'Q41390', chern: 'Q328131', 'johann-bernoulli': 'Q227897',
}
const biographical = people.map(row => {
  const entry = person(row)
  if (legacyWikidataIds[entry.id]) entry.wikidataId = legacyWikidataIds[entry.id]
  if (ancientRegions.has(entry.id)) {
    entry.places = entry.places.map(place => ({ ...place, precision: 'region',
      note: 'The marker gives the approximate region associated with this figure.' }))
  }
  if (entry.id === 'leibniz') {
    entry.places.push({ place: 'paris', role: 'worked', date: range(1672, 1676), precision: 'city',
      source: entry.sources[0], note: 'Leibniz worked on the calculus during his years in Paris.' })
  }
  if (entry.id === 'banach') {
    entry.wikidataId = 'Q180217'
    entry.places[0] = { place: 'lviv', role: 'worked', date: range(1922), precision: 'city',
      source: entry.sources[0], note: 'Banach became extraordinary professor of mathematics at Jan Kazimierz University in 1922.' }
  }
  return entry
})

export const entities: Entity[] = [
  scholar, ...biographical, ...reviewedPeople, ...wikimediaCohortPeople, ...polishCohortPeople, ...works.map(work),
  {
    ...person(['takebe-katahiro', 'Takebe Katahiro', 1664, 1739, '', 'Analysis', 'Takebe',
      'Takebe helped develop and transmit the mathematics of the Seki school. His Tetsujutsu Sankei presents his own research methods.']),
    wikidataId: 'Q662447',
  },
  {
    ...person(['sophus-lie', 'Sophus Lie', 1842, 1899, '', 'Geometry', 'Lie',
      'Lie developed a theory of continuous groups of transformations and used it to study differential equations.']),
    wikidataId: 'Q30769', aliases: ['Marius Sophus Lie'],
    places: [{ place: 'leipzig', role: 'worked', date: range(1886, 1898), precision: 'city',
      source: mac('Biographies/Lie', 'Sophus Lie'), note: 'This marker covers his professorship in Leipzig.' }],
  },
  {
    id: 'florence-nightingale', wikidataId: 'Q37103', name: 'Florence Nightingale', kind: 'person',
    disciplines: ['mathematics'], branches: ['Probability'],
    dates: [{ role: 'lifespan', range: range(1820, 1910), precision: 'range', source: mac('Biographies/Nightingale', 'Florence Nightingale') }],
    places: [{ place: 'london', role: 'worked', date: range(1853), precision: 'city',
      source: mac('Biographies/Nightingale', 'Florence Nightingale'),
      note: 'This marker records her appointment as superintendent of a London nursing institution in 1853.' }],
    context: 'Nightingale used records of illness and mortality to argue for reforms in military hospitals and later in civilian health care.',
    significance: 'Her use of polar area diagrams helped communicate mortality statistics to readers who were unfamiliar with statistical tables.',
    sources: [mac('Biographies/Nightingale', 'Florence Nightingale'), {
      title: 'Florence Nightingale · King’s College London',
      url: 'https://www.kcl.ac.uk/people/florence-nightingale',
    }],
  },
  {
    id: 'mahalanobis', wikidataId: 'Q561478', name: 'Prasanta Chandra Mahalanobis', aliases: ['P. C. Mahalanobis'],
    kind: 'person', disciplines: ['mathematics'], branches: ['Probability'],
    dates: [{ role: 'lifespan', range: range(1893, 1972), precision: 'range', source: mahalanobisMemoir }],
    places: [{ place: 'kolkata', role: 'worked', precision: 'city', source: mahalanobisMemoir,
      note: 'Kolkata represents his statistical work in Calcutta, including at the Indian Statistical Institute.' }],
    context: 'Mahalanobis developed methods for large-scale sample surveys and founded the Indian Statistical Institute in Calcutta.',
    sources: [mahalanobisMemoir, {
      title: 'Founder profile · Indian Statistical Institute',
      url: 'https://www.isical.ac.in/static/about/our_founder',
    }],
  },
  {
    id: 'mirzakhani', name: 'Maryam Mirzakhani', kind: 'person', disciplines: ['mathematics'],
    branches: ['Geometry', 'Topology'], dates: [{ role: 'lifespan', range: range(1977, 2017), precision: 'range' }],
    places: [{ place: 'stanford', role: 'worked', precision: 'city', date: range(2008, 2017) }],
    context: 'Mirzakhani studied the geometry of surfaces and the dynamics of their moduli spaces. She became the first woman awarded the Fields Medal in 2014.',
    sources: [mac('Biographies/Mirzakhani', 'Maryam Mirzakhani'), {
      title: 'Fields Medal announcement · Stanford University',
      url: 'https://news.stanford.edu/stories/2014/08/stanfords-maryam-mirzakhani-wins-fields-medal',
    }], featured: true,
  },
]
const exhibit = entities.find(entry => entry.id === 'dubois-charts')
exhibit?.places.push({ place: 'atlanta', role: 'worked', precision: 'city', date: range(1900), source: {
  title: 'Creation of the charts · Library of Congress',
  url: 'https://blogs.loc.gov/picturethis/2020/04/african-americans-at-the-turn-of-the-20th-century-a-graphic-visualization/',
}, note: 'Atlanta University was the site of preparation. The charts were exhibited in Paris.' })

export const entityById = Object.fromEntries(entities.map(entity => [entity.id, entity])) as Record<string, Entity>
const edge = (from: string, type: Relationship['type'], to: string, sourceId = from): Relationship =>
  ({ from, type, to, source: entityById[sourceId].sources[0] })

export const relationships: Relationship[] = [
  edge('al-jabr', 'written by', initialId),
  edge(initialId, 'worked at', 'house-wisdom'),
  edge('thabit', 'related to', 'house-wisdom'),
  edge('al-kindi', 'related to', 'house-wisdom'),
  edge('rhind', 'written by', 'ahmes'),
  edge('elements', 'written by', 'euclid'),
  edge('archimedes-pi', 'discovered by', 'archimedes'),
  edge('almagest', 'written by', 'ptolemy'),
  edge('liu-commentary', 'written by', 'liu-hui'),
  edge('liu-commentary', 'depends on', 'nine-chapters'),
  edge('aryabhatiya', 'written by', 'aryabhata'),
  edge('zero-rules', 'related to', 'brahmagupta'),
  edge('amicable', 'proved by', 'thabit'),
  edge('khayyam-cubics', 'written by', 'omar-khayyam'),
  edge('liber-abaci', 'written by', 'fibonacci'),
  edge('nasir-al-din', 'worked at', 'maragha'),
  edge('jade-mirror', 'written by', 'zhu'),
  edge('mathematical-treatise-nine-sections', 'written by', 'qin'),
  edge('kerala-series', 'discovered by', 'madhava'),
  edge('al-kashi', 'worked at', 'samarkand-observatory'),
  edge('summa', 'written by', 'pacioli'),
  edge('ars-magna', 'written by', 'cardano'),
  edge('ars-magna', 'influenced by', 'tartaglia'),
  edge('decimal-fractions', 'written by', 'stevin'),
  edge('logarithms', 'written by', 'napier'),
  edge('la-geometrie', 'written by', 'descartes'),
  edge('pascal', 'collaborated with', 'fermat'),
  edge('pascal-fermat', 'related to', 'pascal'),
  edge('pascal-fermat', 'related to', 'fermat'),
  edge('differentials', 'written by', 'leibniz'),
  edge('principia', 'written by', 'newton'),
  edge('bridges', 'discovered by', 'euler'),
  edge('disquisitiones', 'written by', 'gauss'),
  edge('analytical-notes', 'written by', 'lovelace'),
  edge('nightingale-army-health', 'written by', 'florence-nightingale'),
  edge('riemann-hypothesis', 'related to', 'riemann', 'riemann'),
  edge('hilbert-problems', 'related to', 'hilbert'),
  edge('poincare-conjecture', 'related to', 'poincare', 'poincare'),
  edge('noether-theorem', 'proved by', 'noether'),
  edge('hardy', 'collaborated with', 'ramanujan'),
  edge('banach', 'collaborated with', 'hugo-steinhaus'),
  edge('helena-rasiowa', 'student of', 'andrzej-mostowski'),
  edge('samuel-eilenberg', 'student of', 'karol-borsuk'),
  edge('jozef-marcinkiewicz', 'collaborated with', 'juliusz-schauder'),
  { from: 'malgorzata-klimek', type: 'collaborated with', to: 'agnieszka-malinowska', source: {
    title: 'Variational methods for the fractional Sturm–Liouville problem · Journal of Mathematical Analysis and Applications',
    url: 'https://www.sciencedirect.com/science/article/pii/S0022247X14001383',
  }, note: 'Klimek and Malinowska published this 2014 paper with Tatiana Odzijewicz.' },
  { ...edge('zbigniew-ciesielski', 'student of', 'wladyslaw-orlicz'),
    note: 'Orlicz supervised Ciesielski’s doctorate, completed in 1960.' },
  { ...edge('alfred-tarski', 'student of', 'stanislaw-lesniewski'),
    note: 'Leśniewski supervised Tarski’s doctoral work at the University of Warsaw.' },
  { ...edge('edward-marczewski', 'student of', 'waclaw-sierpinski'),
    note: 'Marczewski submitted his 1932 thesis under Sierpiński’s supervision.' },
  { ...edge('stanislaw-lesniewski', 'collaborated with', 'jan-lukasiewicz'),
    note: 'Leśniewski and Łukasiewicz helped found the Warsaw School of Logic.' },
  { ...edge('czeslaw-olech', 'collaborated with', 'stanislaw-golab'),
    note: 'Olech and Gołąb published a 1954 paper on Simpson’s quadrature formula.' },
  edge('incompleteness', 'proved by', 'godel'),
  edge('computable-numbers', 'written by', 'turing'),
  edge('weil', 'worked at', 'institute-advanced-study'),
  edge('fermat-proof', 'related to', 'fermat'),
  edge('ricci-flow', 'related to', 'poincare-conjecture'),
  edge('mirzakhani-medal', 'related to', 'mirzakhani'),
  edge('takebe-katahiro', 'student of', 'seki-takakazu'),
  { from: 'kazimierz-zorawski', type: 'student of', to: 'sophus-lie', source: {
    title: 'Oberwolfach Reports · History of Mathematics, 2023',
    url: 'https://publications.mfo.de/bitstream/handle/mfo/4083/OWR_2023_47.pdf?isAllowed=y&sequence=4#page=31',
  }, note: 'Żorawski studied with Lie in Leipzig before completing his doctorate in 1891.' },
  { ...edge('al-jabr', 'related to', 'elements'), note: 'Historians have debated the influence of Euclid’s geometry on Al-Khwarizmi’s algebra.' },
]

export type Filters = { branch: string; kind: Kind | ''; discipline: string }
export const filtersDefault: Filters = { branch: '', kind: '', discipline: 'mathematics' }
export type Mode = 'period' | 'cumulative'

export function matchesFilter(entry: Entity, filters: Filters) {
  return entry.disciplines.includes(filters.discipline) &&
    (!filters.kind || entry.kind === filters.kind) &&
    (!filters.branch || entry.branches.includes(filters.branch))
}

export function visibleIn(value: YearRange, selection: YearRange | null, mode: Mode) {
  return !selection || overlaps(value, mode === 'period' ? selection : [extent[0], selection[1]])
}

export function visibleMapRecords(filters: Filters, selection: YearRange | null, mode: Mode, playback: YearRange | null) {
  const dateVisible = (date: YearRange) => visibleIn(date, selection, mode) && visibleIn(date, playback, 'period')
  return entities.filter(entity => matchesFilter(entity, filters)).flatMap(entity => {
    const mapped = entity.places.filter(assertion => assertion.role !== 'birth')
    const recordVisible = entity.dates.some(date => dateVisible(date.range))
    const locations = mapped.filter(assertion => assertion.date ? dateVisible(assertion.date) : recordVisible)
    return locations.length || (!mapped.length && recordVisible) ? [{ entity, locations }] : []
  })
}

export function relatedTo(id: string) {
  return relationships.filter(edge => edge.from === id || edge.to === id).map(edge => ({
    ...edge, entity: entityById[edge.from === id ? edge.to : edge.from], incoming: edge.to === id,
  }))
}

export function relatedPlaceCoordinates(id: string, fromPlace: string, records: ReturnType<typeof visibleMapRecords>) {
  return relatedTo(id).flatMap(({ entity }) => {
    const record = records.find(({ entity: candidate }) => candidate.id === entity.id)
    const assertion = record?.locations.find(location => location.place !== fromPlace)
    return assertion ? [places[assertion.place].coordinates] : []
  })
}

export const normalize = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/ł/g, 'l')
export const searchable = entities.map(entity => ({
  entity, terms: normalize([entity.name, ...(entity.aliases ?? []), ...entity.branches,
    ...entity.places.map(place => places[place.place]?.name)].join(' ')),
}))

export const reviewedEntities = [...entities]
const reviewedIdentity = new Set(reviewedEntities.flatMap(entity => entity.wikidataId ? [entity.wikidataId] : []))
export function publishCollected(rows: Collected[]) {
  let changed = false
  for (const row of rows) {
    if (reviewedIdentity.has(row.q)) continue
    const id = 'wikidata-' + row.q
    const previous = entityById[id]
    const entity = sourcedPerson(row)
    if (previous && JSON.stringify(previous) === JSON.stringify(entity)) continue
    if (previous) {
      entities.splice(entities.indexOf(previous), 1)
      searchable.splice(searchable.findIndex(item => item.entity === previous), 1)
      delete entityById[id]
      changed = true
    }
    if (entity) {
      entityById[id] = entity
      entities.push(entity)
      searchable.push({ entity, terms: normalize([...row.names, row.q].join(' ')) })
      changed = true
    }
  }
  return changed
}
publishCollected(collectionIndex)

