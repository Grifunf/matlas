import { create } from 'zustand'
import { entityById, filtersDefault, initialId, matchesFilter, visibleIn, type Filters, type Mode } from './catalog'
import { extent, overlaps, type YearRange } from './schema'

export type BaseLayer = 'terrain' | 'coastlines' | 'borders'
type State = {
  filters: Filters
  domain: YearRange
  selection: YearRange | null
  mode: Mode
  selectedId: string | null
  selectedDate: number
  selectedPlace: string | null
  mapRequest: number
  baseLayer: BaseLayer
  connections: boolean
  setFilter: (filters: Partial<Filters>) => void
  setDomain: (domain: YearRange) => void
  setSelection: (range: YearRange | null) => void
  setMode: (mode: Mode) => void
  select: (id: string, origin: 'map' | 'timeline' | 'navigation', place?: string, date?: number) => void
  close: () => void
  setBaseLayer: (layer: BaseLayer) => void
  toggleConnections: () => void
  reset: () => void
}

export function clampDomain([start, end]: YearRange): YearRange {
  const maxSpan = extent[1] - extent[0]
  const span = Math.max(1, Math.min(end - start, maxSpan))
  const left = Math.min(extent[1] - span, Math.max(extent[0], start))
  return [left, left + span]
}

export function zoomDomain(domain: YearRange, factor: number, anchor = 0.5): YearRange {
  const center = domain[0] + (domain[1] - domain[0]) * anchor
  return clampDomain([center + (domain[0] - center) * factor, center + (domain[1] - center) * factor])
}

const keyDate = (id: string) => {
  const date = entityById[id].dates[0].range
  return Math.round((date[0] + date[1]) / 2)
}

export const useAtlas = create<State>((set) => ({
  filters: filtersDefault, domain: extent, selection: null, mode: 'period',
  selectedId: initialId, selectedDate: keyDate(initialId), selectedPlace: null, mapRequest: 0,
  baseLayer: 'terrain', connections: false,
  setFilter: (filters) => set(state => {
    const next = { ...state.filters, ...filters }
    const selected = state.selectedId && entityById[state.selectedId]
    return { filters: next, selectedId: selected && matchesFilter(selected, next) ? selected.id : null }
  }),
  setDomain: (domain) => set({ domain: clampDomain(domain) }),
  setSelection: (selection) => set(state => {
    const selected = state.selectedId && entityById[state.selectedId]
    return { selection, selectedId: selected && selected.dates.some(date => visibleIn(date.range, selection, state.mode)) ? selected.id : null }
  }),
  setMode: (mode) => set(state => {
    const selected = state.selectedId && entityById[state.selectedId]
    return { mode, selectedId: selected && selected.dates.some(date => visibleIn(date.range, state.selection, mode)) ? selected.id : null }
  }),
  select: (id, origin, place, date) => set(state => {
    const entity = entityById[id]
    const dateIndex = date ?? 0
    const bounds = entity.dates[dateIndex].range
    const cursor = Math.round((bounds[0] + bounds[1]) / 2)
    const span = state.domain[1] - state.domain[0]
    const mustReveal = cursor < state.domain[0] || cursor > state.domain[1]
    const nextSpan = origin === 'navigation' ? Math.min(span, Math.max(110, (bounds[1] - bounds[0]) * 2.5)) : span
    const domain = mustReveal || origin === 'navigation'
      ? clampDomain([cursor - nextSpan / 2, cursor + nextSpan / 2]) : state.domain
    const placeToFocus = entity.places.find(assertion => assertion.place === place)
      ?? entity.places.find(assertion => assertion.date && overlaps(assertion.date, bounds))
      ?? entity.places[0]
    return {
      selectedId: id, selectedDate: cursor, selectedPlace: placeToFocus?.place ?? null, domain,
      mapRequest: state.mapRequest + (origin !== 'map' ? 1 : 0),
      filters: matchesFilter(entity, state.filters) ? state.filters : { ...filtersDefault, discipline: entity.disciplines[0] },
      selection: visibleIn(bounds, state.selection, state.mode) &&
        (!placeToFocus?.date || visibleIn(placeToFocus.date, state.selection, state.mode)) ? state.selection : null,
    }
  }),
  close: () => set({ selectedId: null }),
  setBaseLayer: (baseLayer) => set({ baseLayer }),
  toggleConnections: () => set(state => ({ connections: !state.connections })),
  reset: () => set(state => ({
    filters: filtersDefault, domain: extent, selection: null, mode: 'period', selectedId: null,
    selectedPlace: null, mapRequest: state.mapRequest + 1, baseLayer: 'terrain', connections: false,
  })),
}))

