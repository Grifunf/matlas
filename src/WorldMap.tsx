import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass, Globe2, Layers3, LocateFixed, Minus, Plus, X } from 'lucide-react'
import maplibregl, { type GeoJSONSource, type Map as AtlasMap, type StyleSpecification } from 'maplibre-gl'
import type { FeatureCollection, LineString, Point } from 'geojson'
import { entities, entityById, matchesFilter, places, relatedTo, visibleIn } from './catalog'
import { formatDate, kinds, markerColor, type Coordinate } from './schema'
import { useAtlas, type BaseLayer } from './store'

const asset = (file: string) => import.meta.env.BASE_URL + file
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
  },
  layers: [
    { id: 'water', type: 'background', paint: { 'background-color': '#cbd3c4' } },
    { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#e5d9bb' } },
    { id: 'relief-west', type: 'raster', source: 'west', paint: { 'raster-opacity': 0.80 } },
    { id: 'relief-east', type: 'raster', source: 'east', paint: { 'raster-opacity': 0.80 } },
    { id: 'coast', type: 'line', source: 'land', paint: { 'line-color': '#938e75', 'line-opacity': 0.55, 'line-width': 0.7 } },
    { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': '#cbd3c4' } },
    { id: 'rivers', type: 'line', source: 'rivers', paint: { 'line-color': '#8aa8a6', 'line-opacity': 0.44, 'line-width': 0.55 } },
    { id: 'borders', type: 'line', source: 'borders', layout: { visibility: 'none' }, paint: { 'line-color': '#7e766a', 'line-width': 0.8, 'line-dasharray': [3, 2] } },
    { id: 'grid', type: 'line', source: 'grid', paint: { 'line-color': '#6e786a', 'line-opacity': 0.22, 'line-width': 0.5 } },
    { id: 'paths', type: 'line', source: 'paths', paint: { 'line-color': '#734c23', 'line-width': 2, 'line-dasharray': [2, 1.5], 'line-opacity': 0.75 } },
    { id: 'cluster-aura', type: 'circle', source: 'markers', filter: ['has', 'point_count'], paint: {
      'circle-color': '#364c43', 'circle-opacity': 0.18,
      'circle-radius': ['step', ['get', 'point_count'], 15, 8, 18, 30, 22],
    } },
    { id: 'clusters', type: 'circle', source: 'markers', filter: ['has', 'point_count'], paint: {
      'circle-color': '#304942', 'circle-stroke-color': '#efe1bd', 'circle-stroke-width': 1.2,
      'circle-radius': ['step', ['get', 'point_count'], 11, 8, 14, 30, 17],
    } },
    { id: 'points', type: 'circle', source: 'markers', filter: ['!', ['has', 'point_count']], paint: {
      'circle-radius': 5.5, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#333f37',
      'circle-stroke-width': ['case', ['==', ['get', 'approximate'], true], 1.5, 1],
      'circle-opacity': ['case', ['==', ['get', 'approximate'], true], 0.60, 1],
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

const selectable = ['clusters', 'points']
const home: Coordinate = [15, 23]
const homeZoom = (width: number, height: number) => Math.max(0.05, Math.min(1.15, Math.log2(Math.min(width / 480, height / 238))))

const layerLabels: Record<BaseLayer, string> = { terrain: 'Shaded relief', coastlines: 'Coastlines', borders: 'Modern borders' }

type Projection = {
  labels: { name: string; x: number; y: number; water?: boolean }[]
  clusters: { count: number; x: number; y: number; key: number }[]
  selected: { x: number; y: number } | null
}

export function WorldMap() {
  const host = useRef<HTMLDivElement>(null)
  const mapRef = useRef<AtlasMap | null>(null)
  const selectedRef = useRef<Coordinate | null>(null)
  const refreshRef = useRef<() => void>(() => undefined)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [layerMenu, setLayerMenu] = useState(false)
  const [choices, setChoices] = useState<MarkerProperties[]>([])
  const [hover, setHover] = useState<{ x: number; y: number; label: string } | null>(null)
  const [projection, setProjection] = useState<Projection>({ labels: [], clusters: [], selected: null })
  const { filters, selection, mode, selectedId, selectedPlace, mapRequest, baseLayer, connections, select,
    setBaseLayer, toggleConnections } = useAtlas()
  const selected = selectedId ? entityById[selectedId] : undefined
  const activePlace = selected?.places.find(item => item.place === selectedPlace) ?? selected?.places[0]
  const location = activePlace && places[activePlace.place]

  const markers = useMemo<Markers>(() => ({
    type: 'FeatureCollection',
    features: entities.filter(entity => matchesFilter(entity, filters)).flatMap(entity =>
      entity.places.filter(place => place.role !== 'birth' &&
        (place.date ? visibleIn(place.date, selection, mode) : entity.dates.some(date => visibleIn(date.range, selection, mode))))
        .map(assertion => ({
          type: 'Feature', geometry: { type: 'Point', coordinates: places[assertion.place].coordinates },
          properties: { id: entity.id, name: entity.name, place: assertion.place, color: markerColor(entity.kind),
            approximate: assertion.precision !== 'city' },
        })),
    ),
  }), [filters, selection, mode])
  const activeLocation = markers.features.some(feature => feature.properties.id === selectedId &&
    feature.properties.place === activePlace?.place) ? location : undefined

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
      setFailed(true)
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
        const seen = new Set<number>()
        const clusters = map.queryRenderedFeatures({ layers: ['clusters'] }).flatMap(feature => {
          if (feature.geometry.type !== 'Point') return []
          const key = Number(feature.properties.cluster_id)
          if (seen.has(key)) return []
          seen.add(key)
          const { x, y } = map.project(feature.geometry.coordinates as Coordinate)
          return [{ count: Number(feature.properties.point_count), x, y, key }]
        })
        const selected = selectedRef.current ? map.project(selectedRef.current) : null
        setProjection({
          labels: map.getZoom() < 2.45 ? labels.map(label => ({ ...label, ...map.project(label.coordinates) })) : [],
          clusters, selected: selected && selected.x > 0 && selected.y > 0 &&
            selected.x < element.clientWidth && selected.y < element.clientHeight ? selected : null,
        })
      })
    }
    refreshRef.current = refresh
    map.on('load', () => { setReady(true); refresh() })
    map.on('move', refresh)
    map.on('sourcedata', refresh)
    map.on('mousemove', event => {
      if (!map.getLayer('points')) return
      const feature = map.queryRenderedFeatures(event.point, { layers: selectable })[0]
      canvas.style.cursor = feature ? 'pointer' : ''
      setHover(feature?.layer.id === 'points' ? {
        x: event.point.x, y: event.point.y, label: String(feature.properties.name),
      } : null)
    })
    map.on('mouseout', () => setHover(null))
    map.on('movestart', () => { setHover(null); setChoices([]) })
    map.on('click', async event => {
      if (!map.getLayer('points')) return
      const features = map.queryRenderedFeatures(event.point, { layers: selectable })
      const hit = features[0]
      setChoices([])
      if (!hit || hit.geometry.type !== 'Point') return
      if (hit.layer.id === 'clusters') {
        const source = map.getSource('markers') as GeoJSONSource
        const id = Number(hit.properties.cluster_id)
        try {
          const leaves = await source.getClusterLeaves(id, Number(hit.properties.point_count), 0)
          if (mapRef.current !== map) return
          const sites = new Set(leaves.map(leaf => leaf.properties?.place))
          const revealZoom = await source.getClusterExpansionZoom(id)
          if (mapRef.current !== map) return
          if (sites.size === 1 || revealZoom > 7) {
            setChoices(leaves.map(leaf => leaf.properties as MarkerProperties))
          } else {
            map.easeTo({ center: hit.geometry.coordinates as Coordinate, zoom: revealZoom, duration: 520 })
          }
        } catch {
          return
        }
      } else {
        const items = features.filter(feature => feature.layer.id === 'points')
        const distinct = new Map(items.map(item => [item.properties.id, item.properties as MarkerProperties]))
        if (distinct.size > 1) setChoices([...distinct.values()])
        else useAtlas.getState().select(hit.properties.id, 'map', hit.properties.place)
      }
    })
    const observer = new ResizeObserver(() => map.resize())
    observer.observe(element)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      mapRef.current = null
      refreshRef.current = () => undefined
      map.remove()
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    const source = mapRef.current?.getSource('markers') as GeoJSONSource | undefined
    source?.setData(markers)
    setChoices([])
  }, [markers, ready])

  useEffect(() => {
    selectedRef.current = activeLocation?.coordinates ?? null
    refreshRef.current()
  }, [activeLocation, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !mapRequest) return
    map.resize()
    if (location) map.easeTo({ center: location.coordinates, zoom: Math.max(map.getZoom(), 3.2), duration: 650 })
    else if (!useAtlas.getState().selectedId) {
      map.easeTo({ center: home, zoom: homeZoom(map.getContainer().clientWidth, map.getContainer().clientHeight), duration: 650 })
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
      features: selectedId && activeLocation && connections ? relatedTo(selectedId).flatMap(({ entity }) => {
        const assertion = entity.places.find(item => item.place !== activePlace?.place &&
          markers.features.some(feature => feature.properties.id === entity.id && feature.properties.place === item.place))
        if (!assertion) return []
        return [{ type: 'Feature', properties: {}, geometry: { type: 'LineString',
          coordinates: [activeLocation.coordinates, places[assertion.place].coordinates] } }]
      }) : [],
    }
    const source = mapRef.current?.getSource('paths') as GeoJSONSource | undefined
    source?.setData(paths)
  }, [ready, selectedId, activeLocation, activePlace, connections, markers])

  const count = new Set(markers.features.map(feature => feature.properties.id)).size
  function resetMap() {
    const map = mapRef.current
    if (!map) return
    map.easeTo({ center: home, zoom: homeZoom(map.getContainer().clientWidth, map.getContainer().clientHeight), duration: 450 })
  }

  return <section className="map-frame" aria-label="World map">
    <div ref={host} className="atlas-map" />
    {failed && <div className="map-unavailable"><Globe2 /><p>The map requires WebGL. Search and the timeline remain available.</p></div>}
    <div className="cartography" aria-hidden="true">
      {projection.labels.map(label => <span key={label.name} className={label.water ? 'water-label' : 'land-label'} style={{ left: label.x, top: label.y }}>{label.name}</span>)}
      {projection.clusters.map(cluster => <span key={cluster.key} className="cluster-number" style={{ left: cluster.x, top: cluster.y }}>{cluster.count}</span>)}
    </div>
    {selected && activeLocation && projection.selected && <div className="map-selection" key={selected.id + activePlace?.place}
      style={{ left: projection.selected.x, top: projection.selected.y }}>
      <span className="selected-pin" />
      <button className="map-callout" onClick={() => select(selected.id, 'map', activePlace?.place)}>
        <span>{activeLocation.name}</span><small>{selected.name}</small>
      </button>
    </div>}
    <div className="map-meta"><Globe2 size={15}/><span>WORLD ATLAS</span><i/><span className="map-count" aria-live="polite">{count} mapped records</span></div>
    <div className="map-tools">
      <button className="map-tool" aria-label="Map layers" title="Map layers" aria-expanded={layerMenu} onClick={() => setLayerMenu(!layerMenu)}><Layers3 size={17}/></button>
      {layerMenu && <div className="map-layer-menu">
        <h3>Map layers</h3>
        {Object.entries(layerLabels).map(([id, title]) => <label key={id}><input type="radio" name="basemap" checked={id === baseLayer} onChange={() => setBaseLayer(id as BaseLayer)}/>{title}</label>)}
        <label><input type="checkbox" checked={connections} onChange={toggleConnections}/> Related places</label>
      </div>}
      <div className="zoom-stack">
        <button className="map-tool" title="Zoom in" aria-label="Zoom in on map" onClick={() => mapRef.current?.zoomIn()}><Plus size={18}/></button>
        <button className="map-tool" title="Zoom out" aria-label="Zoom out on map" onClick={() => mapRef.current?.zoomOut()}><Minus size={18}/></button>
      </div>
      <button className="map-tool" title="Reset map position" aria-label="Reset map position" onClick={resetMap}><LocateFixed size={17}/></button>
    </div>
    {!failed && <div className="compass-rose" aria-hidden="true"><span>N</span><Compass size={39} strokeWidth={0.75}/></div>}
    <div className="map-legend"><span><i className="legend-person"/>Person</span><span><i className="legend-idea"/>Idea</span><span><i className="legend-record"/>Record</span><span><i className="legend-institution"/>Institution</span></div>
    <a className="map-credit" href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">Natural Earth</a>
    {hover && !choices.length && <div className="map-hover" style={{ left: hover.x, top: hover.y }}>{hover.label}</div>}
    {!!choices.length && <div className="map-choices">
      <div className="map-choices-title"><strong>{choices.length} nearby records</strong><button aria-label="Close nearby records" onClick={() => setChoices([])}><X size={15}/></button></div>
      <div className="map-choices-scroll">{choices.sort((a, b) => a.name.localeCompare(b.name)).map(item => <button key={item.id + item.place} onClick={() => {
        select(item.id, 'map', item.place)
        setChoices([])
      }}><i style={{ background: item.color }} /><span>{item.name}<small>{kinds[entityById[item.id].kind]} · {formatDate(entityById[item.id].dates[0])}</small></span></button>)}</div>
    </div>}
  </section>
}

