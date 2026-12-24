import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowDownRight, ArrowRight, BookOpen, CalendarDays, ChevronDown, ExternalLink,
  GitBranch, ListFilter, MapPin, Orbit, Play, Pause, RotateCcw, Search, Sparkles, X } from 'lucide-react'
import katex from 'katex'
import { PlacesFallback } from './PlacesFallback'
import { filtersDefault, visibleMapRecords, entityById, matchesFilter, normalize, places, relatedTo, searchable, visibleIn } from './catalog'
import { branches, disciplines, eras, extent, formatRange, formatDate, kinds, markerColor, type Entity, type Kind } from './schema'
import { playbackBounds, frameStart, useAtlas } from './store'
import { Timeline } from './Timeline'
import { WorldMap } from './WorldMap'
import { spotlight, spotlights } from './spotlights'
import { portraits } from './portraits'
import sourceIndex from './source-index.json'
import collectionIndex from './collection-index.json'
import type { Collected } from './source-people'

type Indexed = typeof sourceIndex[number] & {
  terms: string
  excerpt?: string
  articleRevision?: string
}
function makeSearchIndex(fresh: Collected[]) {
  const catalogueIds = new Map(Object.values(entityById).flatMap(entry =>
    entry.wikidataId ? [[entry.wikidataId, entry.id] as const] : []))
  const collected = new Map([...collectionIndex, ...fresh].map(row => [row.q, row]))
  const indexed: Indexed[] = []
  const included = new Set<string>()
  for (const row of sourceIndex) {
    const person = collected.get(row.q)
    const names = [...new Set([...row.names, ...(person?.names ?? [])])]
    indexed.push({
      ...row, names, record: row.record || catalogueIds.get(row.q) || '',
      excerpt: person?.excerpt, articleRevision: person?.articleRevision,
      terms: normalize([...names, row.slug, row.q].join(' ')),
    })
    included.add(row.q)
  }
  for (const person of collected.values()) {
    if (included.has(person.q)) continue
    indexed.push({
      ...person, slug: '', dates: '', record: catalogueIds.get(person.q) ?? '',
      terms: normalize([...person.names, person.q].join(' ')),
    })
  }
  return indexed
}
const bundledIndex = makeSearchIndex([])

type FocusTarget = HTMLElement | SVGElement

function SourcePicture({ q, name }: { q: string; name: string }) {
  const row = useAtlas(state => state.localImages.get(q))
  const [failed, setFailed] = useState('')
  if (!row?.imageFile?.startsWith('https://commons.wikimedia.org/wiki/File:') ||
      !/^Q[1-9]\d*$/.test(q) || !row.articleRevision || !/^[1-9]\d*$/.test(row.articleRevision)) return null
  const src = '/collection-images/' + q + '/' + row.articleRevision
  if (failed === src) return null
  return <figure className="detail-image portrait">
    <img src={src} alt={'Wikipedia page image for ' + name} onError={() => setFailed(src)}/>
    <figcaption><a href={row.imageFile} target="_blank" rel="noreferrer">
      Wikipedia page image · Wikimedia Commons <ExternalLink size={10}/>
    </a></figcaption>
  </figure>
}

function SearchBox({ quiet, inputRef, onKeyboardSelect, onPointerSelect }: {
  quiet: boolean
  inputRef: RefObject<HTMLInputElement | null>
  onKeyboardSelect: (opener: FocusTarget) => void
  onPointerSelect: () => void
}) {
  const { select } = useAtlas()
  const formRef = useRef<HTMLFormElement>(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [cursor, setCursor] = useState(-1)
  const dialog = useRef<HTMLDialogElement>(null)
  const [preview, setPreview] = useState<Indexed>()
  const [indexed, setIndexed] = useState(bundledIndex)
  useEffect(() => {
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout> | undefined
    let live = false
    async function refresh() {
      try {
        const response = await fetch('/collection-preview.json', { signal: controller.signal })
        live = response.headers.get('Cache-Control') === 'no-store'
        if (response.ok && response.headers.get('Content-Type')?.includes('application/json')) {
          const rows: Collected[] = await response.json()
          if (!controller.signal.aborted && Array.isArray(rows)) {
            useAtlas.getState().publishCollection(rows)
            setIndexed(makeSearchIndex(rows))
          }
        }
      } catch {
        // The bundled snapshot is available offline and on older servers.
      } finally {
        if (!controller.signal.aborted && (open || live)) timer = setTimeout(refresh, 30000)
      }
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [open])
  const queryTerms = normalize(query.trim()).split(/\s+/).filter(Boolean)
  const resultPlace = (entry: Entity) => {
    const site = entry.places.find(place => place.role !== 'birth')
    return site ? ' / ' + places[site.place].name + (site.precision === 'city' ? '' : ' (approx.)') : ''
  }
  const suggestions = Object.keys(spotlights)
  const curated = queryTerms.length ? searchable.filter(item => queryTerms.every(term => item.terms.includes(term)))
    .sort((a, b) => Number(normalize(b.entity.name).startsWith(queryTerms[0])) - Number(normalize(a.entity.name).startsWith(queryTerms[0])))
    .slice(0, 12).map(item => item.entity) : suggestions.map(id => entityById[id])
  const extra = open && query.trim().length >= 2 ? indexed
    .filter(row => queryTerms.every(term => row.terms.includes(term)) && !curated.some(e => e.id === row.record))
    .sort((a, b) => Number(b.terms.startsWith(queryTerms[0])) - Number(a.terms.startsWith(queryTerms[0])))
    .slice(0, 12) : []
  const results = [...curated, ...extra]

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
      if (event.key === 'Escape') setOpen(false)
    }
    const dismiss = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && !formRef.current?.contains(event.target)) setOpen(false)
    }
    window.addEventListener('keydown', keyboard)
    window.addEventListener('pointerdown', dismiss)
    return () => {
      window.removeEventListener('keydown', keyboard)
      window.removeEventListener('pointerdown', dismiss)
    }
  }, [inputRef])

  const go = (entry: Entity | Indexed, fromKeyboard = false): void => {
    if ('slug' in entry) {
      if (entry.record && entityById[entry.record]) return go(entityById[entry.record], fromKeyboard)
      setPreview(entry)
      setOpen(false)
      setCursor(-1)
      dialog.current?.showModal()
      return
    }
    select(entry.id, 'navigation')
    setQuery('')
    setOpen(false)
    if (fromKeyboard && inputRef.current) onKeyboardSelect(inputRef.current)
    else {
      inputRef.current?.blur()
      onPointerSelect()
    }
  }

  return <><form className="search-box" ref={formRef} role="search" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
  }} onSubmit={event => {
    event.preventDefault()
    const result = results[Math.max(0, cursor)]
    if (open && result) go(result, true)
  }}>
    <Search size={17} aria-hidden="true"/>
    <input ref={inputRef} role="combobox" aria-label="Search the atlas" aria-autocomplete="list" aria-expanded={open}
      aria-controls={open ? 'search-results' : undefined} aria-activedescendant={open && cursor >= 0 ? 'search-item-' + cursor : undefined}
      placeholder="Search people, places, ideas…" value={query} onFocus={() => { setOpen(!quiet); setCursor(-1) }}
      onChange={event => { setOpen(true); setQuery(event.target.value); setCursor(-1) }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault()
          setOpen(true)
          const next = event.key === 'ArrowDown' ? Math.min(results.length - 1, cursor + 1) : Math.max(0, cursor - 1)
          setCursor(results.length ? next : -1)
          requestAnimationFrame(() => document.getElementById('search-item-' + next)?.scrollIntoView({ block: 'nearest' }))
        }
      }}/>
    <kbd>Ctrl K</kbd>
    {open && <div className="search-results" id="search-results" role="listbox" aria-label="Search results" tabIndex={-1}>
      {results.length === 0 && <p>No matching records.</p>}
      {results.map((entry, index) => 'slug' in entry ?
        <button type="button" key={'source-' + (entry.slug || entry.q)} id={'search-item-' + index} role="option" tabIndex={-1}
          aria-selected={cursor === index} onClick={() => go(entry)}>
          <BookOpen size={14}/><span><small>{entry.record ? 'Atlas profile' : 'Source index'} · {entry.dates || entry.q || 'Undated'}</small>{entry.names[0]}</span>
        </button> : <button type="button" key={entry.id} id={'search-item-' + index} role="option" tabIndex={-1}
        aria-selected={cursor === index} onClick={() => go(entry)}>
        <i style={{ background: markerColor(entry.kind) }}/>
        <span>{entry.name}<small>{kinds[entry.kind]} · {formatDate(entry.dates[0])}{resultPlace(entry)}</small></span><ArrowRight size={15}/>
      </button>)}
    </div>}
  </form>
  <dialog ref={dialog} className="source-preview" aria-labelledby="source-name"
    onClose={() => inputRef.current?.focus()}>
    <button type="button" aria-label="Close source" onClick={() => dialog.current?.close()}><X size={18}/></button>
    <small>Source index · Unreviewed</small>
    <h2 id="source-name">{preview?.names[0]}</h2>
    {preview && <>
      {preview.names.length > 1 && <p>{preview.names.slice(1).join(' · ')}</p>}
      {preview.dates && <p>{preview.dates}</p>}
      {preview.q && <SourcePicture q={preview.q} name={preview.names[0]}/>}
      {preview.excerpt && preview.articleRevision && <>
        <p>{preview.excerpt}</p>
        <a target="_blank" rel="noreferrer" href={'https://en.wikipedia.org/wiki/Special:PermanentLink/' + preview.articleRevision}>
          Wikipedia contributors · read the source revision ↗
        </a>
        <a target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0 · shortened plain-text excerpt
        </a>
      </>}
      {preview.slug && <a target="_blank" rel="noreferrer" href={'https://mathshistory.st-andrews.ac.uk/Biographies/' + preview.slug + '/'}>MacTutor biography ↗</a>}
      {preview.q && <a target="_blank" rel="noreferrer" href={'https://www.wikidata.org/wiki/' + preview.q}>Wikidata · {preview.q} ↗</a>}
    </>}
  </dialog></>
}

function Filter({ label, children }: { label: string; children: ReactNode }) {
  return <label className="atlas-filter"><span>{label}</span>{children}<ChevronDown size={12}/></label>
}

function Toolbar({ compact = false }: { compact?: boolean }) {
  const { filters, selection, setFilter, setSelection, setDomain, reset } = useAtlas()
  const era = eras.find(item => item.range[0] === selection?.[0] && item.range[1] === selection?.[1])
  return <div className="toolbar">
    <div className="filters">
      <ListFilter size={17} className="filter-icon" aria-hidden="true"/>
      {disciplines.length > 1 && <Filter label="Discipline">
        <select aria-label="Scientific discipline" value={filters.discipline} onChange={event => setFilter({ discipline: event.target.value })}>
          {disciplines.map(item => <option value={item.id} key={item.id}>{item.title}</option>)}
        </select>
      </Filter>}
      <Filter label="Branch"><select aria-label="Mathematical branch" value={filters.branch} onChange={event => setFilter({ branch: event.target.value })}>
        <option value="">All branches</option>{branches.map(branch => <option key={branch}>{branch}</option>)}
      </select></Filter>
      <Filter label="Period"><select aria-label="Historical period" value={era?.id ?? (selection ? 'custom' : '')} onChange={event => {
        const period = eras.find(item => item.id === event.target.value)
        setSelection(period?.range ?? null)
        setDomain(period?.range ?? extent)
      }}>
        <option value="">All periods</option>
        {selection && !era && <option value="custom">Custom dates</option>}
        {eras.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></Filter>
      <Filter label="Type"><select aria-label="Object type" value={filters.kind} onChange={event => setFilter({ kind: event.target.value as Kind | '' })}>
        <option value="">All types</option>
        {Object.keys(kinds).filter(kind => searchable.some(({ entity }) => entity.kind === kind)).map(kind => <option key={kind} value={kind}>{kinds[kind as Kind]}</option>)}
      </select></Filter>
    </div>
    {compact ? <button className="clear-filters" onClick={() => {
      setFilter(filtersDefault)
      setSelection(null)
    }}>Clear filters</button> : <button className="reset-button" aria-label="Reset view" onClick={reset}>
      <RotateCcw size={15} aria-hidden="true"/><span>Reset view</span>
    </button>}
  </div>
}

function FeaturedFigures() {
  const { filters, selection, mode, selectedId, select } = useAtlas()
  const figures = Object.entries(spotlights).filter(([id]) => {
    const entity = entityById[id]
    return matchesFilter(entity, filters) && entity.dates.some(date => visibleIn(date.range, selection, mode))
  })

  return <section className="figures" aria-labelledby="figures-title">
    <div className="figures-heading"><Sparkles size={16} aria-hidden="true"/><h2 id="figures-title">Featured figures</h2></div>
    <div className="figure-list">
      {figures.map(([id, figure]) => <button key={id} className="figure" aria-current={id === selectedId ? 'true' : undefined}
        onClick={() => select(id, 'navigation')}>
        <span className="figure-avatar" aria-hidden="true">
          {portraits[id] ? <img src={import.meta.env.BASE_URL + portraits[id].src} alt=""/> : figure.name.slice(0, 1)}
        </span>
        <span className="figure-label"><strong>{figure.name}</strong><small>{figure.contribution}</small></span>
        <ArrowRight size={13} aria-hidden="true"/>
      </button>)}
      {!figures.length && <p className="figures-empty">No featured figures match these filters.</p>}
    </div>
  </section>
}

function Details({ entry, headingRef, onClose, mapUnavailable, globe }: {
  globe: boolean
  entry: Entity
  headingRef: RefObject<HTMLHeadingElement | null>
  onClose: (fromKeyboard: boolean) => void
  mapUnavailable: boolean
}) {
  const { select, selectedPlace, connections, toggleConnections } = useAtlas()
  const [expanded, setExpanded] = useState(false)
  const previousRecord = useRef(entry.id)
  useLayoutEffect(() => {
    if (globe && previousRecord.current !== entry.id) {
      setExpanded(false)
      headingRef.current?.focus()
    }
    previousRecord.current = entry.id
  }, [entry.id, globe, headingRef])
  const related = useMemo(() => relatedTo(entry.id), [entry.id])
  const primary = entry.places.find(assertion => assertion.place === selectedPlace) ?? entry.places[0]
  const location = primary && places[primary.place]
  const citations = [...entry.sources, ...entry.dates.map(date => date.source), primary?.source, location?.source,
    ...related.map(link => link.source)]
    .filter(source => source !== undefined)
  const sources = citations.filter((source, index) => citations.findIndex(item => item.url === source.url) === index)
  const notation = useMemo(() => entry.notation
    ? katex.renderToString(entry.notation, { throwOnError: false, trust: false }) : null, [entry.notation])
  const featured = spotlight(entry.id)
  const portrait = portraits[entry.id]
  const image = portrait ?? entry.image
  const significance = entry.significance ?? featured?.significance
  const bodyRef = useRef<HTMLDivElement>(null)
  useEffect(() => { bodyRef.current?.scrollTo(0, 0) }, [entry.id])

  const preview = globe && !expanded
  return <aside className={preview ? 'details preview' : 'details'} aria-label="Selected record" id="selected-profile" tabIndex={-1}>
    <div className="details-top"><span>{featured ? <Sparkles size={14}/> : <i style={{ background: markerColor(entry.kind) }}/>}
      {featured ? 'Featured mathematician' : kinds[entry.kind]}</span>
      <button className="detail-close" aria-label="Close record" title="Close record"
        onClick={event => onClose(event.detail === 0)}><X size={18}/></button>
    </div>
    <div className="details-body" ref={bodyRef} key={entry.id}>
      <h2 ref={headingRef} tabIndex={-1}>{entry.name}</h2>
      {(featured || entry.subtitle || preview) && <p className="subtitle">{featured?.contribution ?? entry.subtitle ?? entry.context}</p>}
      <div className="detail-meta">
        <span><CalendarDays size={14}/>{formatDate(entry.dates[0])}</span>
        {location && <span><MapPin size={14}/>{location.name}{primary.precision !== 'city' && ' (approx.)'}</span>}
      </div>
      {globe && <button className="read-record" aria-expanded={expanded} aria-controls="record-story"
        onClick={() => {
          bodyRef.current?.scrollTo(0, 0)
          setExpanded(!expanded)
        }}>
        {expanded ? 'Show summary' : 'Read full record'}<ChevronDown size={17}/>
      </button>}
      <div id="record-story" hidden={preview}>
      {!image && entry.wikidataId && <SourcePicture q={entry.wikidataId} name={entry.name}/>}
      {image && <figure className={'detail-image' + (portrait ? ' portrait' : '')}>
        <img src={import.meta.env.BASE_URL + image.src} alt={image.alt}/>
        <figcaption><a href={image.source.url} target="_blank" rel="noreferrer">{image.source.title} <ExternalLink size={10}/></a>
          {portrait?.license && <a href={portrait.license} target="_blank" rel="noreferrer">License <ExternalLink size={10}/></a>}</figcaption>
      </figure>}
      {significance && <section className="significance-bubble">
        <h3><Sparkles size={14}/> Why it matters</h3><p>{significance}</p>
      </section>}
      <section className="detail-section">
        <h3>Historical context</h3><p>{entry.context}</p>
      </section>
      {notation && <section className="detail-section"><h3>Notation</h3><div className="notation" dangerouslySetInnerHTML={{ __html: notation }}/></section>}
      {entry.attributionNote && <p className="detail-note">{entry.attributionNote}</p>}
      {primary?.note && <p className="detail-note">{primary.note}</p>}
      {entry.dates.length > 1 && <section className="detail-section"><h3>Associated dates</h3>
        <div className="related-list">{entry.dates.map((item, index) => <button key={index} onClick={() => select(entry.id, 'timeline', undefined, index)}>
          <span>{formatDate(item)}<small>{item.role}</small></span><ArrowRight size={14}/></button>)}</div>
      </section>}
      {entry.places.length > 1 && <section className="detail-section"><h3>Associated places</h3>
        <div className="related-list">{entry.places.map(assertion => <button key={assertion.place}
          aria-current={assertion === primary ? 'true' : undefined} onClick={() => select(entry.id, 'navigation', assertion.place)}>
          <span>{places[assertion.place].name}<small>{assertion.note ?? assertion.role}</small></span><MapPin size={14}/></button>)}</div>
      </section>}
      <div className="branch-tags">{entry.branches.map(branch => <span key={branch}>{branch}</span>)}</div>
      {related.length > 0 && <section className="detail-section">
        <div className="section-line"><h3>Connections</h3>{!mapUnavailable && <button title="Show related places on map" aria-label="Show related places on map" aria-pressed={connections}
          className={connections ? 'connection-toggle active' : 'connection-toggle'} onClick={toggleConnections}><GitBranch size={16}/></button>}</div>
        <div className="related-list">{related.map(link => <button key={link.entity.id + link.type} onClick={() => select(link.entity.id, 'navigation')}>
          <span>{link.entity.name}<small>{link.incoming && <ArrowDownRight size={10}/>} {link.type === 'student of'
            ? (link.incoming ? 'student' : 'teacher') : link.type}{link.note && ' · ' + link.note}</small></span><ArrowRight size={14}/>
        </button>)}</div>
      </section>}
      <section className="detail-section sources">
        <h3><BookOpen size={14}/> Sources</h3>
        {sources.map(source => <a href={source.url} key={source.url} target="_blank" rel="noreferrer">{source.title}<ExternalLink size={12}/></a>)}
      </section>
      </div>
    </div>
  </aside>
}

export function App() {
  const { selectedId, close, filters, mode, domain, selection, playback, centuries, togglePlayback } = useAtlas()
  const searchInput = useRef<HTMLInputElement>(null)
  const profileHeading = useRef<HTMLHeadingElement>(null)
  const profileOpener = useRef<{ record: string | null; target: FocusTarget } | null>(null)
  const [profileRequest, setProfileRequest] = useState<{ focus: boolean } | null>(null)
  const [mapUnavailable, setMapUnavailable] = useState(false)
  const [workspace, setWorkspace] = useState(false)
  const [surface, setSurface] = useState<'time' | 'profile' | 'tools' | 'places' | null>(null)
  const globe = !workspace && !mapUnavailable
  const bounds = playbackBounds(domain, selection, mode)
  const replay = playback && playback.year === playback.end
  const playLabel = replay ? 'Replay' : playback?.playing ? 'Pause' : playback ? 'Resume' : 'Play'
  const toolsOpen = surface === 'tools' || surface === 'places'
  const activeFilters = Number(!!filters.kind) + Number(!!filters.branch) + Number(!!selection)
  const previousWorkspace = useRef(workspace)
  const back = useRef<HTMLButtonElement>(null)
  const dates = useRef<HTMLButtonElement>(null)
  const explore = useRef<HTMLButtonElement>(null)
  const entry = selectedId ? entityById[selectedId] : undefined

  useLayoutEffect(() => {
    if (previousWorkspace.current === workspace) return
    previousWorkspace.current = workspace
    const target = workspace ? back.current : explore.current
    target?.focus()
  }, [workspace])

  useLayoutEffect(() => {
    if (profileRequest?.focus) profileHeading.current?.focus()
    else if (profileRequest && window.matchMedia('(max-width: 940px)').matches) {
      profileHeading.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
  }, [profileRequest])

  const focusProfile = (target: FocusTarget) => {
    setSurface('profile')
    profileOpener.current = { record: useAtlas.getState().selectedId, target }
    setProfileRequest({ focus: true })
  }

  const closeProfile = (fromKeyboard: boolean) => {
    const opener = profileOpener.current
    profileOpener.current = null
    setSurface(null)
    if (!globe) close()
    if (!fromKeyboard) return
    const target = opener?.record === selectedId && opener.target.isConnected ? opener.target
      : globe ? explore.current : searchInput.current
    target?.focus()
  }

  const dismiss = () => {
    setSurface(null)
    if (surface === 'time') requestAnimationFrame(() => dates.current?.focus())
    else if (toolsOpen) explore.current?.focus()
    else closeProfile(true)
  }

  return <div className={globe ? 'atlas-app orbit' : 'atlas-app'} onKeyDown={event => {
    if (globe && surface && event.key === 'Escape' && !event.defaultPrevented) dismiss()
  }}>
    <header className="masthead" onFocus={event => { if (globe && event.target === searchInput.current) setSurface(null) }}>
      <div className="brand">
        {workspace && !mapUnavailable ? <button className="brand-mark" ref={back} aria-label="Return to globe" title="Return to globe" onClick={() => {
          setWorkspace(false)
          setSurface(null)
        }}><Orbit size={26}/></button> : <div className="brand-mark"><Orbit size={26} strokeWidth={1.45}/></div>}
        <div><h1>Matlas</h1><p>The history of mathematics in geography and time</p></div>
      </div>
      {globe && <button className="enter-atlas" ref={explore} aria-expanded={toolsOpen}
        onClick={() => setSurface(toolsOpen ? null : 'tools')}>Explore{activeFilters > 0 && <span>{activeFilters}</span>}<ChevronDown size={16}/></button>}
      <SearchBox quiet={globe} inputRef={searchInput} onKeyboardSelect={focusProfile}
        onPointerSelect={() => { setSurface('profile'); setProfileRequest({ focus: false }) }}/>
    </header>
    {globe && toolsOpen && <section className="explore-panel" aria-label="Explore atlas">
      <div className="explore-head">
        {surface === 'places' ? <button onClick={() => setSurface('tools')}>Back to filters</button> : <h2>Explore</h2>}
        <button key={surface} autoFocus onClick={dismiss} aria-label="Close exploration"><X size={18}/></button>
      </div>
      {surface === 'places' ? <PlacesFallback inPanel records={visibleMapRecords(filters, selection, mode,
        playback ? [frameStart(playback, centuries), playback.year] : null)} onOpenProfile={() => {
          if (explore.current) focusProfile(explore.current)
        }}/> : <>
        <Toolbar compact/>
        <button onClick={() => setSurface('places')}><MapPin size={16}/>Places and records</button>
        <button onClick={() => { setWorkspace(true); setSurface(null) }}><Orbit size={16}/>Flat map</button>
      </>}
    </section>}
    {!globe && <Toolbar/>}
    <main className={entry ? 'explorer with-details' : 'explorer'}>
      {!globe && <FeaturedFigures/>}
      <WorldMap globe={globe} panelOpen={toolsOpen || surface === 'time'} timelineOpen={surface === 'time'} showSite={globe && surface === 'profile'} onBrowse={() => setSurface(null)} onPick={opener => {
        if (!globe) return
        if (opener) focusProfile(opener)
        else {
          profileOpener.current = null
          setSurface('profile')
          setProfileRequest({ focus: true })
        }
      }} unavailable={mapUnavailable} onUnavailable={setMapUnavailable} onOpenProfile={focusProfile}/>
      {entry && (!globe || surface === 'profile') && <Details globe={globe} entry={entry} headingRef={profileHeading} onClose={closeProfile} mapUnavailable={mapUnavailable}/>}
      {globe && <div className="time-dock" hidden={surface === 'time'}>
        <button className="quick-play" title={playLabel} aria-label={playLabel + ' timeline'} disabled={!bounds} onClick={togglePlayback}>
          {replay ? <RotateCcw size={17}/> : playback?.playing ? <Pause size={17}/> : <Play size={17}/>}
        </button>
        <button className="date-line" ref={dates} aria-expanded={surface === 'time'} aria-controls="time-chart"
          onClick={() => setSurface('time')}>
          {formatRange(playback ? [frameStart(playback, centuries), playback.year] : bounds ?? selection ?? extent)}
          <ChevronDown size={18}/>
        </button>
      </div>}
      <Timeline onFold={globe && surface === 'time' ? dismiss : undefined} onKeyboardSelect={target => focusProfile(globe && dates.current ? dates.current : target)} onPointerSelect={() => setSurface('profile')}/>
    </main>
  </div>
}

