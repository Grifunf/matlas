import { ArrowRight } from 'lucide-react'
import { places, type visibleMapRecords } from './catalog'
import { formatDate, formatRange, type Entity, type PlaceAssertion } from './schema'
import { useAtlas } from './store'

type PlaceRecord = { entity: Entity; assertion?: PlaceAssertion }

export function PlacesFallback({ records, onOpenProfile, inPanel = false }: {
  inPanel?: boolean
  records: ReturnType<typeof visibleMapRecords>
  onOpenProfile: (opener: HTMLButtonElement) => void
}) {
  const { select, selectedId, selectedPlace } = useAtlas()
  const byPlace = new Map<string, PlaceRecord[]>()
  const unlocated: PlaceRecord[] = []
  for (const { entity, locations } of records) {
    if (!locations.length) unlocated.push({ entity })
    for (const assertion of locations) {
      const group = byPlace.get(assertion.place) ?? []
      group.push({ entity, assertion })
      byPlace.set(assertion.place, group)
    }
  }
  const groups = [...byPlace].sort(([a], [b]) => places[a].name.localeCompare(places[b].name, 'en'))
    .map(([id, entries]) => ({ id, title: places[id].name, entries }))
  if (unlocated.length) groups.push({ id: '', title: 'No mapped location', entries: unlocated })

  return <section className={inPanel ? "places-fallback" : "map-frame places-fallback"} aria-labelledby="places-heading">
    <header>
      <h2 id="places-heading">Places and records</h2>
      {!inPanel && <p>Interactive map unavailable.</p>}
    </header>
    <div className="places-scroll">
      {groups.length ? <ul role="list">
        {groups.map(({ id, title, entries }) => <li key={id}>
          <details>
            <summary>{title}</summary>
            <ul role="list">
              {[...entries].sort((a, b) => a.entity.name.localeCompare(b.entity.name, 'en')).map(({ entity, assertion }) => {
                const precision = assertion?.precision === 'region' ? 'Approximate region'
                  : assertion?.precision === 'debated' ? 'Debated location' : undefined
                const date = assertion?.date ? formatRange(assertion.date) : formatDate(entity.dates[0])
                const current = entity.id === selectedId && (!assertion || assertion.place === selectedPlace)
                return <li key={entity.id}>
                  <button type="button" aria-current={current || undefined} onClick={event => {
                    select(entity.id, 'places', assertion?.place)
                    onOpenProfile(event.currentTarget)
                  }}>
                    <span>{entity.name}<small>{date}{precision && ' · ' + precision}</small></span>
                    <ArrowRight size={14} aria-hidden="true"/>
                  </button>
                </li>
              })}
            </ul>
          </details>
        </li>)}
      </ul> : <p role="status">No records match these filters.</p>}
    </div>
  </section>
}
