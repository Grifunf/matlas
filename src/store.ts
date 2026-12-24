import { create } from 'zustand'
import { entityById, filtersDefault, initialId, matchesFilter, publishCollected, visibleIn, type Filters, type Mode } from './catalog'
import type { Collected } from './source-people'
import { extent, overlaps, type YearRange } from './schema'

export type BaseLayer = 'terrain' | 'coastlines' | 'borders'
export const playbackSpeeds = [0.5, 1, 2] as const
type PlaybackSpeed = typeof playbackSpeeds[number]
type Playback = { start: number; end: number; year: number; playing: boolean }
type State = {
  catalogueVersion: number
  localImages: Map<string, Collected>
  publishCollection: (rows: Collected[]) => void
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
  playback: Playback | null
  centuries: boolean
  setCenturies: (enabled: boolean) => void
  playbackSpeed: PlaybackSpeed
  setPlaybackSpeed: (speed: PlaybackSpeed) => void
  seekPlayback: (year: number) => void
  togglePlayback: () => void
  advancePlayback: () => void
  stopPlayback: () => void
  setFilter: (filters: Partial<Filters>) => void
  setDomain: (domain: YearRange) => void
  setSelection: (range: YearRange | null) => void
  setPeriod: (period: YearRange | null) => void
  setMode: (mode: Mode) => void
  select: (id: string, origin: 'map' | 'places' | 'timeline' | 'navigation', place?: string, date?: number) => void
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

export function playbackBounds(domain: YearRange, selection: YearRange | null, mode: Mode): YearRange | null {
  const start = Math.ceil(selection && mode === 'period' ? Math.max(domain[0], selection[0]) : domain[0])
  const end = Math.floor(selection ? Math.min(domain[1], selection[1]) : domain[1])
  return start < end ? [start, end] : null
}

// Astronomical year 0 closes the first century BCE.
const centuryEnd = (year: number, end: number) => Math.min(end, Math.ceil(year / 100) * 100) || 0

export function frameStart(frame: Playback, centuries: boolean) {
  return centuries ? Math.max(frame.start, Math.floor((frame.year - 1) / 100) * 100 + 1) : frame.start
}

const keyDate = (id: string) => {
  const date = entityById[id].dates[0].range
  return Math.round((date[0] + date[1]) / 2)
}

export const useAtlas = create<State>((set) => ({
  catalogueVersion: 0,
  localImages: new Map(),
  publishCollection: rows => {
    const localImages = new Map(rows.filter(row => row.imageFile).map(row => [row.q, row]))
    const changed = publishCollected(rows)
    set(state => ({
      localImages,
      catalogueVersion: state.catalogueVersion + Number(changed),
      ...(state.selectedId && !entityById[state.selectedId]
        ? { selectedId: null, selectedDate: 0, selectedPlace: null } : {}),
    }))
  },
  filters: filtersDefault, domain: extent, selection: null, mode: 'period',
  selectedId: initialId, selectedDate: keyDate(initialId), selectedPlace: null, mapRequest: 0,
  centuries: false, setCenturies: centuries => set({ centuries, playback: null }),
  baseLayer: 'terrain', connections: false, playback: null, playbackSpeed: 1,
  setPlaybackSpeed: (playbackSpeed) => set({ playbackSpeed }),
  seekPlayback: (target) => set(state => {
    const bounds = playbackBounds(state.domain, state.selection, state.mode)
    if (!bounds || !Number.isFinite(target)) return state
    const [start, end] = bounds
    const year = Math.max(start, Math.min(end, Math.round(target)))
    return { playback: { start, end, year: state.centuries ? centuryEnd(year, end) : year, playing: false } }
  }),
  togglePlayback: () => set(state => {
    const current = state.playback
    if (current && current.year < current.end) return { playback: { ...current, playing: !current.playing } }
    const bounds = playbackBounds(state.domain, state.selection, state.mode)
    if (!bounds) return state
    const [start, end] = bounds
    return { playback: { start, end, year: state.centuries ? centuryEnd(start, end) : start, playing: !state.centuries || centuryEnd(start, end) < end } }
  }),
  advancePlayback: () => set(state => {
    const current = state.playback
    if (!current?.playing) return state
    const step = Math.ceil((current.end - current.start) / 32)
    const year = state.centuries ? centuryEnd(current.year + 1, current.end) : Math.min(current.year + step, current.end)
    return { playback: { ...current, year, playing: year < current.end } }
  }),
  stopPlayback: () => set({ playback: null }),
  setFilter: (filters) => set(state => {
    const next = { ...state.filters, ...filters }
    const selected = state.selectedId && entityById[state.selectedId]
    return { playback: null, filters: next, selectedId: selected && matchesFilter(selected, next) ? selected.id : null }
  }),
  setDomain: (domain) => set({ playback: null, domain: clampDomain(domain) }),
  setPeriod: (selection) => set(state => {
    const selected = state.selectedId && entityById[state.selectedId]
    return {
      playback: null, selection, mode: 'period', domain: selection ?? extent,
      selectedId: selected && selected.dates.some(date => visibleIn(date.range, selection, 'period')) ? selected.id : null,
    }
  }),
  setSelection: (selection) => set(state => {
    const selected = state.selectedId && entityById[state.selectedId]
    return { playback: null, selection, selectedId: selected && selected.dates.some(date => visibleIn(date.range, selection, state.mode)) ? selected.id : null }
  }),
  setMode: (mode) => set(state => {
    const selected = state.selectedId && entityById[state.selectedId]
    return { playback: null, mode, selectedId: selected && selected.dates.some(date => visibleIn(date.range, state.selection, mode)) ? selected.id : null }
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
      playback: null, selectedId: id, selectedDate: cursor, selectedPlace: placeToFocus?.place ?? null, domain,
      mapRequest: state.mapRequest + (origin === 'navigation' || origin === 'timeline' ? 1 : 0),
      filters: matchesFilter(entity, state.filters) ? state.filters : { ...filtersDefault, discipline: entity.disciplines[0] },
      selection: origin === 'places' || (visibleIn(bounds, state.selection, state.mode) &&
        (!placeToFocus?.date || visibleIn(placeToFocus.date, state.selection, state.mode))) ? state.selection : null,
    }
  }),
  close: () => set({ selectedId: null }),
  setBaseLayer: (baseLayer) => set({ baseLayer }),
  toggleConnections: () => set(state => ({ connections: !state.connections })),
  reset: () => set(state => ({
    playback: null, filters: filtersDefault, domain: extent, selection: null, mode: 'period', selectedId: null,
    centuries: false, selectedPlace: null, mapRequest: state.mapRequest + 1, baseLayer: 'terrain', connections: false, playbackSpeed: 1,
  })),
}))

