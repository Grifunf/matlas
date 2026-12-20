import { range, type Citation, type Entity, type Kind, type PlaceAssertion } from './schema'

export const mac = (path: string, title: string): Citation => ({
  title: `${title} · MacTutor`,
  url: `https://mathshistory.st-andrews.ac.uk/${path}/`,
})

export type PersonRow = [
  id: string, name: string, birth: number, death: number, place: string,
  branch: string, biography: string, context: string, approximate?: boolean, featured?: boolean,
]

export function person([id, name, birth, death, place, branch, biography, context, approximate, featured]: PersonRow): Entity {
  const source = mac(`Biographies/${biography}`, name)
  return {
    id, name, kind: 'person', disciplines: ['mathematics'], branches: [branch],
    dates: [{ range: range(birth, death), role: 'lifespan', precision: approximate ? 'circa' : 'range', source }],
    places: place ? [{ place, role: 'worked', precision: 'city', source }] : [],
    context, sources: [source], featured,
  }
}

export type WorkRow = [
  id: string, name: string, kind: Kind, start: number, end: number, place: string,
  branch: string, source: Citation, context: string, options?: Partial<Pick<Entity,
  'aliases' | 'subtitle' | 'significance' | 'attributionNote' | 'notation' | 'image' | 'featured' | 'wikidataId'>> & {
    datePrecision?: Entity['dates'][number]['precision']
    locationPrecision?: PlaceAssertion['precision']
    placeNote?: string
  },
]

export function work([id, name, kind, start, end, place, branch, source, context, options = {}]: WorkRow): Entity {
  const { datePrecision, locationPrecision, placeNote, ...details } = options
  return {
    id, name, kind, disciplines: ['mathematics'], branches: [branch],
    dates: [{
      range: range(start, end), role: kind === 'publication' ? 'publication' : 'event',
      precision: datePrecision ?? (start === end ? 'year' : 'range'), source,
    }],
    places: place ? [{
      place, role: locationPrecision === 'region' ? 'region' : kind === 'publication' ? 'publication' : 'event',
      precision: locationPrecision ?? 'city', note: placeNote, source,
    }] : [],
    context, sources: [source], ...details,
  }
}

