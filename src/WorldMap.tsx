import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownRight, Compass, Globe2, Layers3, LocateFixed, Minus, Plus, Sparkles, X } from 'lucide-react'
import maplibregl, { type GeoJSONSource, type Map as AtlasMap, type StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection, LineString, Point } from 'geojson'
import { entityById, places, relatedPlaceCoordinates, visibleMapRecords } from './catalog'
import { connectionSegments } from './map-geometry'
import { formatDate, kinds, markerColor, type Coordinate } from './schema'
import { frameStart, useAtlas, type BaseLayer } from './store'
import { spotlight, spotlights } from './spotlights'
import { PlacesFallback } from './PlacesFallback'
import { portraits } from './portraits'

const asset = (file: string) => import.meta.env.BASE_URL + file
function PersonAvatar({ id, name }: { id: string; name: string }) {
  const portrait = portraits[id]
  return <span className="person-avatar" aria-hidden="true">
    {portrait ? <img src={asset(portrait.src)} alt=""/>
      : name.split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('')}
  </span>
}
const empty: FeatureCollection = { type: 'FeatureCollection', features: [] }
type MarkerProperties = { id: string; place: string; name: string; color: string; approximate: boolean }
type Markers = FeatureCollection<Point, MarkerProperties>

const grid: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    ...Array.from({ length: 13 }, (_, index) => {
      const longitude = index * 30 - 180
      return [[longitude, -80], [longitude, 80]]
    }),
    ...Array.from({ length: 9 }, (_, index) => {
      const latitude = index * 20 - 80
      return [[-180, latitude], [0, latitude], [180, latitude]]
    }),
  ].map(coordinates => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } })),
}

const style: StyleSpecification = {
  version: 8,
  sources: {
    land: { type: 'geojson', data: asset('land.geojson') },
    lakes: { type: 'geojson', data: asset('lakes.geojson') },
    rivers: { type: 'geojson', data: asset('rivers.geojson') },
    borders: { type: 'geojson', data: asset('borders.geojson') },
    west: { type: 'image', url: asset('relief-west.webp'), coordinates: [[-179.99, 84], [0, 84], [0, -84], [-179.99, -84]] },
    east: { type: 'image', url: asset('relief-east.webp'), coordinates: [[0, 84], [179.99, 84], [179.99, -84], [0, -84]] },
    grid: { type: 'geojson', data: grid },
    paths: { type: 'geojson', data: empty },
    markers: { type: 'geojson', data: empty, cluster: true, clusterRadius: 38, clusterMaxZoom: 7 },
    featured: { type: 'geojson', data: empty },
  },
  layers: [
    { id: 'water', type: 'background', paint: { 'background-color': '#111b33' } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#293858' } },
    { id: 'relief-west', type: 'raster', source: 'west', paint: { 'raster-opacity': 0.72, 'raster-hue-rotate': 175 } },
    { id: 'relief-east', type: 'raster', source: 'east', paint: { 'raster-opacity': 0.72, 'raster-hue-rotate': 175 } },
    { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#869cc7', 'line-opacity': 0.56, 'line-width': 0.7 } },
    { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': '#15233e' } },
    { id: 'rivers', type: 'line', source: 'rivers', paint: { 'line-color': '#a0b8d7', 'line-opacity': 0.36, 'line-width': 0.55 } },
    { id: 'borders', type: 'line', source: 'borders', layout: { visibility: 'none' }, paint: { 'line-color': '#a3a9d2', 'line-width': 0.8, 'line-dasharray': [3, 2] } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#7185b3', 'line-opacity': 0.28, 'line-width': 0.55 } },
    { id: 'paths', type: 'line', source: 'paths', paint: { 'line-color': '#c3fb8f', 'line-width': 1.8, 'line-dasharray': [2, 1.5], 'line-opacity': 0.85 } },
    { id: 'cluster-aura', type: 'circle', source: 'markers', filter: ['has', 'point_count'], paint: {
      'circle-color': '#9b8cff', 'circle-opacity': 0.15,
      'circle-radius': ['step', ['get', 'point_count'], 13, 14, 16, 36, 19],
    } },
    { id: 'clusters', type: 'circle', source: 'markers', filter: ['has', 'point_count'], paint: {
      'circle-color': '#252e53', 'circle-stroke-color': '#a59afc', 'circle-stroke-width': 1,
      'circle-radius': ['step', ['get', 'point_count'], 9, 14, 11, 36, 13],
    } },
    { id: 'points', type: 'circle', source: 'markers', filter: ['!', ['has', 'point_count']], paint: {
      'circle-radius': 4.5, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#141a31',
      'circle-stroke-width': ['case', ['==', ['get', 'approximate'], true], 1.5, 1],
      'circle-opacity': ['case', ['==', ['get', 'approximate'], true], 0.60, 1],
    } },
    { id: 'featured-halo', type: 'circle', source: 'featured', paint: {
      'circle-color': '#d6fa9b', 'circle-radius': 12, 'circle-opacity': 0.18,
    } },
    { id: 'featured-points', type: 'circle', source: 'featured', paint: {
      'circle-color': '#deffac', 'circle-radius': 5.5, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#131b30',
    } },
  ],
}

const labels: { name: string; coordinates: Coordinate; water?: boolean }[] = [
  { name: 'North America', coordinates: [-110, 53] }, { name: 'South America', coordinates: [-58, -14] },
  { name: 'Europe', coordinates: [16, 62] }, { name: 'Africa', coordinates: [20, 6] },
  { name: 'Asia', coordinates: [92, 54] }, { name: 'Oceania', coordinates: [135, -24] },
  { name: 'Atlantic Ocean', coordinates: [-40, 20], water: true },
  { name: 'Pacific Ocean', coordinates: [-139, 12], water: true },
  { name: 'Indian Ocean', coordinates: [82, -18], water: true },
]

const selectable = ['featured-points', 'clusters', 'points']
const featuredOrder = Object.keys(spotlights)
const home: Coordinate = [15, 23]
const globeZoom = (element: HTMLElement) => Math.max(0,
  Math.log2(Math.min(element.clientWidth * 0.94, element.clientHeight * 0.85) / 157))
const homeZoom = (width: number, height: number) => Math.max(0.05, Math.min(1.15, Math.log2(Math.min(width / 480, height / 238))))

const layerLabels: Record<BaseLayer, string> = { terrain: 'Shaded relief', coastlines: 'Coastlines', borders: 'Modern borders' }

type Anchor = { x: number; y: number }
type Crowd = Anchor & { members: Map<string, MarkerProperties> }

function groupSites(markers: Markers, anchors: Map<string, Anchor>, peopleOnly: boolean) {
  const groups: Crowd[] = []
  for (const { properties: person } of markers.features) {
    if (peopleOnly && entityById[person.id].kind !== 'person') continue
    const point = anchors.get(person.place)
    if (!point) continue
    let group = groups.find(other => Math.hypot(other.x - point.x, other.y - point.y) < (peopleOnly ? 46 : 36))
    if (!group) {
      group = { ...point, members: new Map() }
      groups.push(group)
    }
    const key = peopleOnly ? person.id : person.id + '/' + person.place
    if (!group.members.has(key)) group.members.set(key, person)
  }
  return groups
}

type Projection = {
  anchors: Map<string, Anchor>
  labels: { name: string; x: number; y: number; water?: boolean }[]
  clusters: { x: number; y: number; key: number; count: number; coordinates: Coordinate }[]
  featured: { id: string; place: string; x: number; y: number; alignLeft: boolean; label: string; bubble?: string }[]
  selected: { x: number; y: number } | null
}

export function WorldMap({ globe, panelOpen, timelineOpen, showSite, onBrowse, onPick, unavailable, onUnavailable, onOpenProfile }: {
  globe: boolean
  panelOpen: boolean
  timelineOpen: boolean
  showSite: boolean
  onBrowse: () => void
  onPick: (opener?: HTMLButtonElement) => void
  unavailable: boolean
  onUnavailable: (value: boolean) => void
  onOpenProfile: (opener: HTMLButtonElement) => void
}) {
  const emptyTap = useRef<(() => void) | null>(null)
  useEffect(() => { emptyTap.current = showSite || panelOpen ? onBrowse : null }, [showSite, panelOpen, onBrowse])
  const pickRef = useRef(onPick)
  useEffect(() => { pickRef.current = onPick }, [onPick])
  const host = useRef<HTMLDivElement>(null)
  const mapRef = useRef<AtlasMap | null>(null)
  const selectedRef = useRef<Coordinate | null>(null)
  const significanceRef = useRef(true)
  const refreshRef = useRef<() => void>(() => undefined)
  const [ready, setReady] = useState(false)
  const [layerMenu, setLayerMenu] = useState(false)
  const [showSignificance, setShowSignificance] = useState(true)
  const groupOpener = useRef<HTMLButtonElement>(null)
  const [density, setDensity] = useState(false)
  const peopleView = globe && density
  const [choices, setChoices] = useState<MarkerProperties[]>([])
  useEffect(() => { if (panelOpen) setChoices([]) }, [panelOpen])
  const [hover, setHover] = useState<{ x: number; y: number; label: string } | null>(null)
  const [projection, setProjection] = useState<Projection>({ anchors: new Map(), labels: [], clusters: [], featured: [], selected: null })
  const { filters, selection, mode, selectedId, selectedPlace, mapRequest, baseLayer, connections, select, playback,
    centuries, setBaseLayer, toggleConnections, catalogueVersion } = useAtlas()
  const selected = selectedId ? entityById[selectedId] : undefined
  const activePlace = selected?.places.find(item => item.place === selectedPlace) ?? selected?.places[0]
  const location = activePlace && places[activePlace.place]
  const selectedContribution = selected && spotlight(selected.id)?.contribution
  const playbackStart = playback && frameStart(playback, centuries)
  const playbackYear = playback?.year

  const records = useMemo(() => visibleMapRecords(filters, selection, mode,
    playbackStart == null || playbackYear === undefined ? null : [playbackStart, playbackYear]),
  [filters, selection, mode, playbackStart, playbackYear, catalogueVersion])
  const markers = useMemo<Markers>(() => ({
    type: 'FeatureCollection',
    features: records.flatMap(({ entity, locations }) => locations.map(assertion => ({
      type: 'Feature', geometry: { type: 'Point', coordinates: places[assertion.place].coordinates },
      properties: { id: entity.id, name: entity.name, place: assertion.place, color: markerColor(entity.kind),
        approximate: assertion.precision !== 'city' },
    }))),
  }), [records])
  const sites = useMemo(() => globe && !density ? groupSites(markers, projection.anchors, false) : [],
    [markers, projection.anchors, globe, density])
  const groups = useMemo(() => peopleView
    ? groupSites(markers, projection.anchors, true) : [], [markers, projection.anchors, peopleView])
  const previous = useRef<{ year: number; ids: Set<string> } | null>(null)
  const [arrivals, setArrivals] = useState(new Set<string>())
  useEffect(() => {
    if (playbackYear == null) {
      previous.current = null
      setArrivals(new Set())
      return
    }
    const ids = new Set(markers.features.map(feature => feature.properties.id)
      .filter(id => entityById[id].kind === 'person'))
    const last = previous.current
    previous.current = { year: playbackYear, ids }
    setArrivals(current => new Set(last?.year === playbackYear
      ? [...current].filter(id => ids.has(id))
      : [...ids].filter(id => !last?.ids.has(id))))
  }, [markers, playbackYear])

  const bubbles: { id: string; x: number; y: number }[] = []
  if (playback && peopleView && (!panelOpen || timelineOpen) && !choices.length && arrivals.size && host.current) {
    const { clientWidth, clientHeight } = host.current
    for (const { members, x, y } of groups) {
      if (bubbles.length === 4) break
      if (y < 110 || y > clientHeight - 80) continue
      const candidates = [...members.values()].filter(item =>
        arrivals.has(item.id) && !bubbles.some(bubble => bubble.id === item.id))
      const person = candidates.find(item => portraits[item.id]) ?? candidates[0]
      if (!person) continue
      const center = Math.max(80, Math.min(clientWidth - 80, x))
      if (bubbles.some(bubble => Math.abs(bubble.x - center) < 160 && Math.abs(bubble.y - y) < 36)) continue
      bubbles.push({ id: person.id, x: center, y })
    }
  }

  const activeLocation = markers.features.some(feature => feature.properties.id === selectedId &&
    feature.properties.place === activePlace?.place) ? location : undefined

  async function revealCluster(id: number, count: number, coordinates: Coordinate) {
    const map = mapRef.current
    const source = map?.getSource<GeoJSONSource>('markers')
    if (!map || !source) return
    const state = useAtlas.getState()
    if (state.playback?.playing) state.togglePlayback()
    try {
      const [leaves, zoom] = await Promise.all([
        source.getClusterLeaves(id, count, 0), source.getClusterExpansionZoom(id),
      ])
      if (mapRef.current !== map) return
      const sites = new Set(leaves.map(leaf => leaf.properties?.place))
      if (sites.size === 1 || zoom > 7) setChoices(leaves.map(leaf => leaf.properties as MarkerProperties))
      else map.easeTo({ center: coordinates, zoom, duration: 520 })
    } catch {
      // The cluster may have changed while new filter results were loading.
    }
  }

  useEffect(() => {
    const element = host.current
    if (!element) return
    let map: AtlasMap
    try {
      map = new maplibregl.Map({
        container: element, style, center: home, zoom: homeZoom(element.clientWidth, element.clientHeight),
        minZoom: 0, maxZoom: 9, renderWorldCopies: false, attributionControl: false, dragRotate: false,
      })
    } catch {
      element.replaceChildren()
      onUnavailable(true)
      return
    }

    mapRef.current = map
    map.touchZoomRotate.disableRotation()
    const canvas = map.getCanvas()
    canvas.setAttribute('aria-label', 'Interactive map of mathematical history')
    let frame = 0
    const refresh = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!map.getLayer('clusters')) return
        const visible = (point: Coordinate) => !map.transform.isLocationOccluded(maplibregl.LngLat.convert(point))
        const seen = new Set<number>()
        const spherical = map.getProjection()?.type === 'globe'
        const groups = spherical ? []
          : map.queryRenderedFeatures({ layers: ['clusters'] })
        const clusters = groups.flatMap(feature => {
          if (feature.geometry.type !== 'Point') return []
          const key = Number(feature.properties.cluster_id)
          if (seen.has(key)) return []
          seen.add(key)
          const coordinates = feature.geometry.coordinates as Coordinate
          if (!visible(coordinates)) return []
          const { x, y } = map.project(coordinates)
          if (x < 0 || y < 0 || x > element.clientWidth || y > element.clientHeight) return []
          return [{ x, y, key, coordinates, count: Number(feature.properties.point_count) }]
        })
        const selected = selectedRef.current && visible(selectedRef.current) ? map.project(selectedRef.current) : null
        const hasSelection = selected && selected.x > 0 && selected.y > 0 &&
          selected.x < element.clientWidth && selected.y < element.clientHeight
        const occupied = hasSelection
          ? [{ left: selected.x - 80, right: selected.x + 80, top: selected.y - (significanceRef.current ? 82 : 62), bottom: selected.y + 8 }]
          : []
        const current = useAtlas.getState().selectedId
        const displayed = new Set<string>()
        const candidates = (spherical ? [] : map.queryRenderedFeatures({ layers: ['featured-points'] }))
          .sort((a, b) => featuredOrder.indexOf(a.properties.id) - featuredOrder.indexOf(b.properties.id))
        const featured = candidates.flatMap(feature => {
          const { id, place } = feature.properties as MarkerProperties
          const person = spotlight(id)
          if (!person || id === current || displayed.has(place) || feature.geometry.type !== 'Point') return []
          if (!visible(feature.geometry.coordinates as Coordinate)) return []
          const { x, y } = map.project(feature.geometry.coordinates as Coordinate)
          if (y < 55 || y > element.clientHeight - 40) return []
          const nameWidth = person.name.length * 6.7
          const variants = significanceRef.current ? [person.contribution, undefined] : [undefined]
          for (const bubble of variants) {
            const width = Math.max(nameWidth, (bubble?.length ?? 0) * 5.6) + 16
            const halfHeight = bubble ? 17 : 11
            const left = [x + 10, x - width - 10].find(left => left >= 12 && left + width < element.clientWidth - 48 &&
              !occupied.some(area => left < area.right && left + width > area.left &&
                y - halfHeight < area.bottom && y + halfHeight > area.top))
            if (left === undefined) continue
            displayed.add(place)
            occupied.push({ left, right: left + width, top: y - halfHeight, bottom: y + halfHeight })
            return [{ id, place, x: left < x ? x - 10 : left, y, alignLeft: left < x, label: person.name, bubble }]
          }
          return []
        })
        const anchors = new Map<string, Anchor>()
        if (spherical) {
          for (const [id, place] of Object.entries(places)) {
            if (!visible(place.coordinates)) continue
            const point = map.project(place.coordinates)
            if (point.x >= 0 && point.x <= element.clientWidth && point.y >= 0 && point.y <= element.clientHeight) {
              anchors.set(id, point)
            }
          }
        }
        setProjection({
          anchors,
          labels: map.getZoom() < 2.45 ? labels.filter(label => visible(label.coordinates)).map(label => ({ ...label, ...map.project(label.coordinates) })) : [],
          clusters, featured, selected: hasSelection ? selected : null,
        })
      })
    }
    refreshRef.current = refresh
    map.on('load', () => { setReady(true); refresh() })
    map.on('move', refresh)
    map.on('sourcedata', refresh)
    map.on('idle', refresh)
    map.on('mousemove', event => {
      if (!map.getLayer('points')) return
      const features = map.queryRenderedFeatures(event.point, { layers: selectable })
      const feature = features.find(item => item.layer.id === 'featured-points') ?? features[0]
      canvas.style.cursor = feature ? 'pointer' : ''
      setHover(feature ? {
        x: event.point.x, y: event.point.y,
        label: feature.layer.id === 'clusters' ? 'Explore nearby records' : String(feature.properties.name),
      } : null)
    })
    map.on('mouseout', () => setHover(null))
    map.on('movestart', () => { setHover(null); setChoices([]) })
    map.on('click', event => {
      if (!map.getLayer('points')) return
      const features = map.queryRenderedFeatures(event.point, { layers: selectable })
      const hit = features.find(item => item.layer.id === 'featured-points') ?? features[0]
      setChoices([])
      if (!hit || hit.geometry.type !== 'Point') {
        emptyTap.current?.()
        return
      }
      if (hit.layer.id === 'clusters') {
        void revealCluster(Number(hit.properties.cluster_id), Number(hit.properties.point_count), hit.geometry.coordinates as Coordinate)
      } else {
        const items = features.filter(feature => feature.layer.id === 'points' || feature.layer.id === 'featured-points')
        const distinct = new Map(items.map(item => [item.properties.id, item.properties as MarkerProperties]))
        if (distinct.size > 1) setChoices([...distinct.values()])
        else {
          useAtlas.getState().select(hit.properties.id, 'map', hit.properties.place)
          pickRef.current()
        }
      }
    })
    const observer = new ResizeObserver(() => {
      map.resize()
      if (map.getProjection()?.type === 'globe' && !map.isMoving() && map.getZoom() < 3) {
        map.setZoom(globeZoom(element))
      }
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      mapRef.current = null
      refreshRef.current = () => undefined
      map.remove()
    }
  }, [onUnavailable])

  useEffect(() => {
    if (!ready) return
    const source = mapRef.current?.getSource('markers') as GeoJSONSource | undefined
    const featuredSource = mapRef.current?.getSource('featured') as GeoJSONSource | undefined
    source?.setData({ ...markers, features: markers.features.filter(feature => !spotlight(feature.properties.id)) })
    featuredSource?.setData({ ...markers, features: markers.features.filter(feature => spotlight(feature.properties.id)) })
    setChoices([])
  }, [markers, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const id of ['cluster-aura', 'clusters', 'points', 'featured-halo', 'featured-points', 'paths']) {
      map.setLayoutProperty(id, 'visibility', (id === 'paths' ? peopleView : globe) ? 'none' : 'visible')
    }
    setChoices([])
    refreshRef.current()
  }, [globe, peopleView, ready])

  useEffect(() => {
    selectedRef.current = activeLocation?.coordinates ?? null
    refreshRef.current()
  }, [activeLocation, selectedId, ready])

  useEffect(() => {
    significanceRef.current = showSignificance
    refreshRef.current()
  }, [showSignificance, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !mapRequest) return
    map.resize()
    if (location) map.easeTo({ center: location.coordinates, zoom: Math.max(map.getZoom(), 3.2), duration: 650 })
    else if (!useAtlas.getState().selectedId) {
      map.easeTo({ center: home, zoom: homeZoom(map.getContainer().clientWidth, map.getContainer().clientHeight), duration: 650 })
    } else {
      map.stop()
    }
    // A map request is emitted only for navigation and reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapRequest, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    for (const id of ['relief-west', 'relief-east', 'rivers']) {
      map.setLayoutProperty(id, 'visibility', baseLayer === 'terrain' ? 'visible' : 'none')
    }
    map.setLayoutProperty('borders', 'visibility', baseLayer === 'borders' ? 'visible' : 'none')
  }, [baseLayer, ready])

  useEffect(() => {
    if (!ready) return
    const paths: FeatureCollection<LineString> = {
      type: 'FeatureCollection',
      features: selectedId && activePlace && activeLocation && connections
        ? relatedPlaceCoordinates(selectedId, activePlace.place, records)
          .flatMap(coordinates => connectionSegments(activeLocation.coordinates, coordinates))
          .map(coordinates => ({
            type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates },
          })) : [],
    }
    const source = mapRef.current?.getSource('paths') as GeoJSONSource | undefined
    source?.setData(paths)
  }, [ready, selectedId, activeLocation, activePlace, connections, records])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const element = map.getContainer()
    map.stop()
    map.resize()
    map.setProjection({ type: globe ? 'globe' : 'mercator' })
    map.setSky({ 'atmosphere-blend': globe ? 0.65 : 0 })
    map.setPaintProperty('clusters', 'circle-color', globe ? '#59c7bf' : '#252e53')
    map.setPaintProperty('clusters', 'circle-stroke-color', globe ? '#123746' : '#a59afc')
    map.setPaintProperty('clusters', 'circle-radius', globe ? 4 : ['step', ['get', 'point_count'], 9, 14, 11, 36, 13])
    map.setPaintProperty('cluster-aura', 'circle-color', globe ? '#61e8da' : '#9b8cff')
    map.setPaintProperty('featured-points', 'circle-color', globe ? '#ffe4ad' : '#deffac')
    map.setPaintProperty('featured-points', 'circle-radius', globe ? 4 : 5.5)
    map.setPaintProperty('water', 'background-color', globe ? '#0e3855' : '#111b33')
    map.setPaintProperty('land', 'fill-color', globe ? '#327974' : '#293858')
    map.setPaintProperty('coast', 'line-color', globe ? '#8dfbe1' : '#869cc7')
    for (const id of ['relief-west', 'relief-east']) map.setPaintProperty(id, 'raster-opacity', globe ? 0.38 : 0.72)
    map.jumpTo({ center: home, zoom: globe ? globeZoom(element) : homeZoom(element.clientWidth, element.clientHeight) })
    setChoices([])
    setLayerMenu(false)
    refreshRef.current()
  }, [globe, ready])

  function closeChoices() {
    setChoices([])
    if (globe) groupOpener.current?.focus()
  }

  function resetMap() {
    const map = mapRef.current
    if (!map) return
    map.easeTo({ center: home, zoom: homeZoom(map.getContainer().clientWidth, map.getContainer().clientHeight), duration: 450 })
  }

  if (unavailable) return <PlacesFallback records={records} onOpenProfile={onOpenProfile}/>

  return <section className="map-frame" aria-label="World map">
    <div ref={host} className="atlas-map" />
    {!globe && <div className="cartography" aria-hidden="true">
      {projection.labels.map(label => <span key={label.name} className={label.water ? 'water-label' : 'land-label'} style={{ left: label.x, top: label.y }}>{label.name}</span>)}
    </div>}
    {globe && <button className="people-mode" aria-label="People" aria-pressed={peopleView} title="Count people at nearby sites"
      onClick={() => { setChoices([]); setDensity(!density) }}>People
      {peopleView && <small>{groups.length ? 'Count by area' : 'None in view'}</small>}
    </button>}
    {peopleView && groups.map(({ members: people, x, y }) => {
      const members = [...people.values()]
      const count = members.length
      const newCount = members.filter(item => arrivals.has(item.id)).length
      const person = members[0]
      const size = Math.min(44, 24 + Math.sqrt(count) * 4)
      const level = count >= 25 ? 'high' : count >= 10 ? 'medium' : count >= 4 ? 'low' : 'few'
      return <button key={person.place} className="people-count" data-count={count}
        data-density={level} data-arriving={newCount > 0}
        aria-label={`${count === 1 ? person.name : count + ' people'} near ${places[person.place].name}${newCount ? `, ${newCount} arrived this step` : ''}`}
        style={{ left: x, top: y, width: size, height: size }}
        onClick={event => {
          groupOpener.current = event.currentTarget
          onBrowse()
          if (playback?.playing) useAtlas.getState().togglePlayback()
          setChoices(members)
        }}>{count === 1 ? <PersonAvatar id={person.id} name={person.name}/> : count}</button>
    })}
    {bubbles.map(({ id, x, y }) => {
      const { name } = entityById[id]
      return <span className="person-arrival" data-playing={playback?.playing} aria-hidden="true"
        key={`${playbackYear}:${id}`} style={{ left: x, top: y }}>
        <PersonAvatar id={id} name={name}/>
        <span>{name}</span>
      </span>
    })}
    {sites.map(({ members, x, y }) => {
      const items = [...members.values()]
      const first = items[0]
      const multiple = items.length > 1
      const place = places[first.place].name
      return <button key={first.place} className="globe-site" data-group={multiple}
        style={{ left: x, top: y }}
        aria-label={multiple ? `${items.length} entries near ${place}` : `${first.name}, ${place}`}
        onClick={event => {
          groupOpener.current = event.currentTarget
          if (multiple) {
            onBrowse()
            if (playback?.playing) useAtlas.getState().togglePlayback()
            setChoices(items)
          } else {
            setChoices([])
            select(first.id, 'map', first.place)
            onPick(event.currentTarget)
          }
        }}>{multiple && <span>{items.length}</span>}</button>
    })}
    {!globe && projection.clusters.map(cluster => <button key={cluster.key} className="cluster-glyph"
      aria-label={`Explore ${cluster.count} nearby records`} style={{ left: cluster.x, top: cluster.y }}
      onClick={() => void revealCluster(cluster.key, cluster.count, cluster.coordinates)}>•••</button>)}
    {!globe && projection.featured.map(person => <button key={person.id + person.place} className={person.alignLeft ? 'map-featured left' : 'map-featured'}
      style={{ left: person.x, top: person.y }} aria-label={person.label} aria-description={person.bubble}
      onClick={event => {
        select(person.id, 'map', person.place)
        onPick(event.currentTarget)
      }}>{person.label}
      {showSignificance && person.bubble && <small className="map-significance">{person.bubble}</small>}</button>)}
    {showSite && projection.selected && <span className="site-ring" aria-hidden="true"
      style={{ left: projection.selected.x, top: projection.selected.y }}/>}
    {!globe && selected && activeLocation && projection.selected && <div className="map-selection" key={selected.id + activePlace?.place}
      style={{ left: projection.selected.x, top: projection.selected.y }}>
      <span className="selected-pin" />
      <button className="map-callout" aria-label={`${selected.name} · ${activeLocation.name}`}
        onClick={() => select(selected.id, 'map', activePlace?.place)}>
        {selected.name}<span>{activeLocation.name}</span>
        {showSignificance && selectedContribution && <small className="map-significance">{selectedContribution}</small>}
      </button>
    </div>}
    {!globe && <><div className="map-meta"><Globe2 size={15}/><span>World map</span></div>
    {selected && <a className="profile-jump" href="#selected-profile">View profile <ArrowDownRight size={13}/></a>}
    {markers.features.length === 0 && <p className="map-empty" role="status">No mapped records match this view.</p>}
    <div className="map-tools">
      <button className="map-tool" aria-label="Map layers" title="Map layers" aria-expanded={layerMenu} onClick={() => setLayerMenu(!layerMenu)}><Layers3 size={17}/></button>
      {layerMenu && <div className="map-layer-menu">
        <h3>Map layers</h3>
        {Object.entries(layerLabels).map(([id, title]) => <label key={id}><input type="radio" name="basemap" checked={id === baseLayer} onChange={() => setBaseLayer(id as BaseLayer)}/>{title}</label>)}
        <label><input type="checkbox" checked={connections} onChange={toggleConnections}/> Related places</label>
      </div>}
      <button className="map-tool" aria-label="Significance bubbles" title="Significance bubbles" aria-pressed={showSignificance}
        onClick={() => setShowSignificance(value => !value)}><Sparkles size={16}/></button>
      <div className="zoom-stack">
        <button className="map-tool" title="Zoom in" aria-label="Zoom in on map" onClick={() => mapRef.current?.zoomIn()}><Plus size={18}/></button>
        <button className="map-tool" title="Zoom out" aria-label="Zoom out on map" onClick={() => mapRef.current?.zoomOut()}><Minus size={18}/></button>
      </div>
      <button className="map-tool" title="Reset map position" aria-label="Reset map position" onClick={resetMap}><LocateFixed size={17}/></button>
    </div>
    <div className="compass-rose" aria-hidden="true"><span>N</span><Compass size={39} strokeWidth={0.75}/></div>
    <div className="map-legend"><span><Sparkles size={12}/>Featured</span><span><i className="legend-person"/>Person</span><span><i className="legend-idea"/>Idea</span><span><i className="legend-record"/>Record</span><span><i className="legend-institution"/>Institution</span></div>
    </>}
    <a className="map-credit" href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>
    {!globe && hover && !choices.length && <div className="map-hover" style={{ left: hover.x, top: hover.y }}>{hover.label}</div>}
    {!!choices.length && <div className="map-choices" onKeyDown={event => {
      if (event.key === 'Escape') { event.stopPropagation(); closeChoices() }
    }}>
      <div className="map-choices-title"><strong>{peopleView ? 'People nearby' : 'Nearby records'}</strong><button autoFocus={globe} aria-label="Close nearby records" onClick={closeChoices}><X size={15}/></button></div>
      {peopleView && <p className="people-count-help">Each area counts a person once. People with multiple locations can appear in more than one area.</p>}
      <div className="map-choices-scroll">{[...choices].sort((a, b) =>
        Number(peopleView && arrivals.has(b.id)) - Number(peopleView && arrivals.has(a.id)) ||
        Number(!!spotlight(b.id)) - Number(!!spotlight(a.id)) || a.name.localeCompare(b.name)).map(item => <button key={item.id + item.place} onClick={() => {
        select(item.id, 'map', item.place)
        onPick(globe ? groupOpener.current ?? undefined : undefined)
        setChoices([])
      }}>{spotlight(item.id) ? <Sparkles size={13}/> : <i style={{ background: item.color }} />}<span>{item.name}<small>{peopleView && arrivals.has(item.id) && 'Arrived this step / '}{globe && places[item.place].name + ' / '}{spotlight(item.id)?.contribution ?? kinds[entityById[item.id].kind]} · {formatDate(entityById[item.id].dates[0])}</small></span></button>)}</div>
    </div>}
  </section>
}

