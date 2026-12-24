import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { scaleLinear } from 'd3-scale'
import { select as d3Select } from 'd3-selection'
import { zoom, zoomIdentity, zoomTransform } from 'd3-zoom'
import { CalendarRange, ChevronDown, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, RotateCcw, Square, Telescope, X } from 'lucide-react'
import { spotlight } from './spotlights'
import { entities, matchesFilter, visibleIn } from './catalog'
import { eras, extent, formatDate, formatRange, formatYear, markerColor, overlaps, year, type DateAssertion, type Entity, type YearRange } from './schema'
import { frameStart, playbackBounds, playbackSpeeds, useAtlas, zoomDomain } from './store'

type Item = { entity: Entity; date: DateAssertion; index: number; x: number; end: number }
type Group = { x: number; y: number; end: number; left: number; right: number; items: Item[]; label?: string; labelBefore?: boolean }

const H = 150
const AXIS = 122
const FULL_SPAN = extent[1] - extent[0]
const tickSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000]
const dateOf = (item: Item) => item.date.range[0] + (item.date.range[1] - item.date.range[0]) / 2

function pack(items: Item[], width: number, selectedId: string | null, fullView: boolean): Group[] {
  const groups: Group[] = []
  const lanes = [40, 61, 82, 103]
  const sortByPriority = (a: Item, b: Item) =>
    Number(b.entity.id === selectedId) - Number(a.entity.id === selectedId) ||
    Number(!!spotlight(b.entity.id)) - Number(!!spotlight(a.entity.id)) ||
    Number(!!b.entity.featured) - Number(!!a.entity.featured) || dateOf(a) - dateOf(b)
  for (const item of [...items].sort(sortByPriority)) {
    const x = Math.max(12, Math.min(width - 12, item.x))
    const end = Math.max(12, Math.min(width - 12, item.end))
    const display = spotlight(item.entity.id)?.name ?? item.entity.name
    const name = display.length > 23 ? display.slice(0, 22) + '…' : display
    const labelWidth = name.length * 5.8 + 14
    const wantsLabel = item.entity.id === selectedId || !!spotlight(item.entity.id) ||
      (item.entity.featured && width > 790) || (!fullView && items.length < 20)
    const clearLane = (left: number, right: number) => lanes.find(lane => groups.every(group =>
      group.y !== lane || right + 10 < group.left || left - 11 > group.right))
    const labelBefore = x + labelWidth > width - 12
    const left = labelBefore ? x - labelWidth : x
    const right = labelBefore ? end : Math.max(end, x + labelWidth)
    const labelLane = wantsLabel && left >= 12 ? clearLane(left, right) : undefined
    const available = labelLane ?? clearLane(x, end)
    if (available !== undefined) {
      const label = labelLane !== undefined ? name : undefined
      groups.push({ x, end, left: label ? left : x, right: label ? right : end, y: available, items: [item], label, labelBefore })
    } else {
      const byDistance = [...groups].filter(group => group.items[0].entity.id !== selectedId && !spotlight(group.items[0].entity.id))
        .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))
      const target = byDistance[0]
      if (target) {
        target.items.push(item)
        target.label = undefined
        target.end = target.x
        target.left = target.x
        target.right = target.x
      } else {
        groups.push({ x, end, left: x, right: end, y: lanes[lanes.length - 1], items: [item] })
      }
    }
  }
  return groups
}

export function Timeline({ onFold, onKeyboardSelect, onPointerSelect }: { onFold?: () => void; onPointerSelect?: () => void; onKeyboardSelect: (opener: SVGSVGElement) => void }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const plotRef = useRef<HTMLDivElement>(null)
  const fromRef = useRef<HTMLInputElement>(null)
  const focusDateField = useRef(false)
  const firstOverflowEntry = useRef<HTMLButtonElement>(null)
  const focusOverflow = useRef(false)
  const [width, setWidth] = useState(1000)
  const [picking, setPicking] = useState(false)
  const [draft, setDraft] = useState<YearRange | null>(null)
  const [expanded, setExpanded] = useState<Item[]>([])
  const [inputStart, setInputStart] = useState('')
  const [inputEnd, setInputEnd] = useState('')
  const [dateError, setDateError] = useState('')
  const anchor = useRef<number | null>(null)
  const { domain, selection, mode, filters, selectedId, selectedDate, setDomain, setSelection, setPeriod, setMode, select,
    centuries, setCenturies, playback, playbackSpeed, setPlaybackSpeed, seekPlayback, togglePlayback, advancePlayback, stopPlayback,
    catalogueVersion } = useAtlas()
  const x = useMemo(() => scaleLinear().domain(domain).range([12, width - 12]), [domain, width])
  const base = useMemo(() => scaleLinear().domain(extent).range([12, width - 12]), [width])
  const behaviorRef = useRef<ReturnType<typeof zoom<SVGSVGElement, unknown>> | null>(null)
  const syncingTransform = useRef(false)
  const span = domain[1] - domain[0]
  const playing = playback?.playing ?? false
  const finished = playback?.year === playback?.end && playback !== null
  const playbackAction = playing ? 'Pause' : finished ? 'Replay' : 'Play'
  const playable = playbackBounds(domain, selection, mode)
  const playbackYear = playback?.year ?? playable?.[0]
  const playbackLabel = centuries && playback ? formatRange([frameStart(playback, true), playback.year])
    : playbackYear === undefined ? undefined : formatYear(playbackYear)
  const sliderValue = (year: number) => centuries ? Math.ceil(year / 100) : year

  useLayoutEffect(() => {
    if (picking && focusDateField.current) fromRef.current?.focus()
    focusDateField.current = false
  }, [picking])

  useLayoutEffect(() => {
    if (focusOverflow.current) firstOverflowEntry.current?.focus()
    focusOverflow.current = false
  }, [expanded])

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      if (!document.hidden) advancePlayback()
    }, (centuries ? 1800 : 750) / playbackSpeed)
    return () => window.clearInterval(timer)
  }, [playing, centuries, playbackSpeed, advancePlayback])

  useEffect(() => {
    const plot = plotRef.current
    if (!plot) return
    const resize = new ResizeObserver(items => setWidth(Math.max(100, Math.round(items[0].contentRect.width))))
    resize.observe(plot)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    const node = svgRef.current
    if (!node) return
    const behavior = zoom<SVGSVGElement, unknown>()
      .extent([[12, 0], [width - 12, H]])
      .translateExtent([[12, 0], [width - 12, H]])
      .scaleExtent([1, FULL_SPAN])
      .filter(event => {
        if (event.type === 'wheel') return true
        if (picking || (event.target as Element).closest('.timeline-item, .era-band')) return false
        return !event.button
      })
      .on('zoom', event => {
        if (!event.sourceEvent || syncingTransform.current) return
        setDomain(event.transform.rescaleX(base).domain() as YearRange)
        setExpanded([])
      })
    const chart = d3Select(node)
    chart.call(behavior)
    behaviorRef.current = behavior
    return () => {
      chart.on('.zoom', null)
      behaviorRef.current = null
    }
  }, [width, base, setDomain, picking])

  useEffect(() => {
    if (!svgRef.current || !behaviorRef.current) return
    const k = FULL_SPAN / span
    const offset = 12 - base(domain[0]) * k
    const current = zoomTransform(svgRef.current)
    if (Math.abs(current.k - k) < 1e-8 && Math.abs(current.x - offset) < 1e-8) return
    syncingTransform.current = true
    try {
      d3Select(svgRef.current).call(behaviorRef.current.transform, zoomIdentity.translate(offset, 0).scale(k))
    } finally {
      syncingTransform.current = false
    }
  }, [base, domain, span, picking])

  useEffect(() => {
    setExpanded([])
  }, [filters, selection, mode])

  const items = useMemo(() => entities.filter(entity => matchesFilter(entity, filters)).flatMap(entity =>
    entity.dates.flatMap((date, index) => {
      if (!overlaps(date.range, domain)) return []
      const inPeriod = !selection || visibleIn(date.range, selection, mode)
      if (!inPeriod && entity.id !== selectedId) return []
      const point = date.role !== 'lifespan'
      return [{
        entity, date, index,
        x: x(point ? (date.range[0] + date.range[1]) / 2 : date.range[0]),
        end: x(point ? (date.range[0] + date.range[1]) / 2 : date.range[1]),
      }]
    })), [filters, domain, selection, mode, selectedId, x, catalogueVersion])
  const groups = useMemo(() => pack(items, width, selectedId, span > 1100), [items, selectedId, span, width])
  const step = tickSteps.find(value => value >= span / Math.max(2, Math.floor(width / 105))) ?? 2000
  const ticks: number[] = []
  if (domain[0] <= 0) {
    for (let historical = Math.ceil((1 - domain[1]) / step) * step; historical <= 1 - domain[0]; historical += step) {
      if (historical > 0) ticks.push(year(-historical))
    }
  }
  for (let historical = Math.max(step, Math.ceil(domain[0] / step) * step); historical <= domain[1]; historical += step) {
    if (step === 1 && historical === 1 && ticks.includes(0) && span > 3) continue
    ticks.push(historical)
  }

  const changeZoom = (factor: number) => {
    setExpanded([])
    const cursor = selectedDate >= domain[0] && selectedDate <= domain[1] && selectedId
      ? (selectedDate - domain[0]) / span : 0.5
    setDomain(zoomDomain(domain, factor, cursor))
  }
  const pan = (direction: number) => {
    setExpanded([])
    const shift = direction * span * 0.25
    setDomain([domain[0] + shift, domain[1] + shift])
  }
  const choose = (item: Item, fromKeyboard = false) => {
    select(item.entity.id, 'timeline', undefined, item.index)
    setExpanded([])
    if (fromKeyboard && svgRef.current) onKeyboardSelect(svgRef.current)
    else onPointerSelect?.()
  }
  const visibleRange = draft ?? selection
  const choosePeriod = (period: YearRange | null) => {
    setPeriod(period)
    setPicking(false)
    setDateError('')
    svgRef.current?.focus()
  }
  const toYear = (event: PointerEvent<SVGSVGElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect()
    return Math.max(extent[0], Math.min(extent[1], Math.round(x.invert(event.clientX - bounds.left))))
  }
  const updateBrush = (event: PointerEvent<SVGSVGElement>, done: boolean) => {
    if (anchor.current === null) return
    const end = toYear(event)
    const result: YearRange = [Math.min(anchor.current, end), Math.max(anchor.current, end)]
    if (done) {
      setSelection(result)
      setDraft(null)
      anchor.current = null
      setPicking(false)
    } else setDraft(result)
  }
  const commitTypedRange = () => {
    const valid = (value: string) => /^-?\d+$/.test(value) && Number(value) !== 0 &&
      year(Number(value)) >= extent[0] && year(Number(value)) <= extent[1]
    if (!valid(inputStart) || (inputEnd && !valid(inputEnd))) {
      setDateError('Use a year from 3200 BCE to 2025 CE. Enter BCE years with a minus sign.')
      return
    }
    const a = year(Number(inputStart))
    const b = inputEnd ? year(Number(inputEnd)) : a
    const bounds: YearRange = [Math.min(a, b), Math.max(a, b)]
    const padding = Math.max(40, (bounds[1] - bounds[0]) * .15)
    setSelection(bounds)
    setDomain([bounds[0] - padding, bounds[1] + padding])
    setPicking(false)
    setDateError('')
    svgRef.current?.focus()
  }

  return <section id="time-chart" className="timeline" aria-label="Historical timeline">
    <div className="timeline-head">
      <div className="timeline-name"><Telescope size={19}/><h2>Timeline</h2><span>{formatRange(domain.map(Math.round) as YearRange)}</span>
        {onFold && <button autoFocus className="fold-time" aria-label="Close timeline" onClick={onFold}><X size={18}/></button>}
      </div>
      <div className="timeline-controls">
        <div className="playback-controls">
          <button className="tool-button playback-button" aria-label={`${playbackAction} timeline`}
            disabled={!playable}
            onClick={() => { setPicking(false); setExpanded([]); togglePlayback() }}>
            {playing ? <Pause size={14}/> : finished ? <RotateCcw size={14}/> : <Play size={14}/>}
            <span>{playbackAction}</span>
          </button>
          <button className="tool-button playback-stop" aria-label="Stop timeline" title="Stop timeline"
            disabled={!playback} onClick={stopPlayback}><Square size={12}/></button>
        </div>
        <button className={picking ? 'tool-button active' : 'tool-button'} title="Select a date or drag a range" aria-pressed={picking}
          onClick={event => {
            focusDateField.current = !picking && event.detail === 0
            stopPlayback()
            setPicking(!picking)
            setExpanded([])
            setDateError('')
          }}><CalendarRange size={15}/><span>Select dates</span></button>
        <label className="mode-control"><select aria-label="Timeline display mode" value={mode} onChange={event => {
          const value = event.target.value as typeof mode
          setMode(value)
          if (value === 'cumulative' && !selection) setSelection([selectedId ? selectedDate : Math.round(domain[1]), selectedId ? selectedDate : Math.round(domain[1])])
        }}><option value="period">In period</option><option value="cumulative">Up to date</option></select><ChevronDown size={12}/></label>
        <div className="timeline-zoom">
          <button title="Pan earlier" aria-label="Pan timeline earlier" onClick={() => pan(-1)}><ChevronLeft size={15}/></button>
          <button title="Zoom out" aria-label="Zoom out timeline" onClick={() => changeZoom(2)}><Minus size={16}/></button>
          <button title="Zoom in" aria-label="Zoom in timeline" onClick={() => changeZoom(.5)}><Plus size={16}/></button>
          <button title="Pan later" aria-label="Pan timeline later" onClick={() => pan(1)}><ChevronRight size={15}/></button>
        </div>
        {selection && <button className="history-selection" onClick={() => setSelection(null)} title="Clear selected period">{formatRange(selection)} <X size={12}/></button>}
      </div>
    </div>
    <div className="playback-settings">
      <select className="step-mode" aria-label="Playback steps" value={centuries ? 'century' : 'continuous'}
        onChange={event => setCenturies(event.target.value === 'century')}>
        <option value="continuous">Continuous</option>
        <option value="century">Century</option>
      </select>
      <label className="playback-seek">
        <span>Seek</span>
        <input type="range" min={sliderValue(playable?.[0] ?? 0)} max={sliderValue(playable?.[1] ?? 0)} step={1} value={sliderValue(playbackYear ?? 0)}
          aria-label="Seek playback year" aria-valuetext={playbackLabel}
          disabled={!playable || picking} onChange={event => {
            setExpanded([])
            seekPlayback(event.currentTarget.valueAsNumber * (centuries ? 100 : 1))
          }}/>
      </label>
      <output className="playback-clock" aria-label="Playback year" aria-live="off">
        {playbackLabel}
      </output>
      <label className="mode-control playback-speed">
        <span>Speed</span>
        <select aria-label="Playback speed" value={playbackSpeed} onChange={event => {
          const speed = playbackSpeeds.find(value => value === Number(event.currentTarget.value))
          if (speed !== undefined) setPlaybackSpeed(speed)
        }}>
          {playbackSpeeds.map(speed => <option key={speed} value={speed}>{speed}×</option>)}
        </select>
        <ChevronDown size={12}/>
      </label>
    </div>
    {picking && <form className="date-picker" onSubmit={event => { event.preventDefault(); commitTypedRange() }}>
      <div className="period-presets" role="group" aria-label="Historical periods">
        {eras.map(era => <button key={era.id} type="button" onClick={() => choosePeriod(era.range)}
          aria-pressed={mode === 'period' && selection?.[0] === era.range[0] && selection[1] === era.range[1]}>
          <strong style={{ color: era.color }}>{era.name}</strong>
          <span>{formatRange(era.range)}</span>
        </button>)}
        <button type="button" aria-pressed={!selection} onClick={() => choosePeriod(null)}>
          <strong>All periods</strong><span>{formatRange(extent)}</span>
        </button>
      </div>
      <p>Click a year or drag a range on the timeline.</p>
      <label>From <input ref={fromRef} inputMode="text" placeholder="−300 or 825" value={inputStart} onChange={event => setInputStart(event.target.value.replace('−', '-'))}/></label>
      <label>To <input inputMode="text" placeholder="Optional" value={inputEnd} onChange={event => setInputEnd(event.target.value.replace('−', '-'))}/></label>
      <button type="submit">Apply</button>
      {dateError && <p role="alert">{dateError}</p>}
    </form>}
    <div className="timeline-plot" ref={plotRef}>
      <svg ref={svgRef} width={width} height={H} className={picking ? 'is-picking' : ''} aria-label="Time chart"
        onPointerDown={event => {
          if (!picking || event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          anchor.current = toYear(event)
          setDraft([anchor.current, anchor.current])
        }}
        onPointerMove={event => { if (picking) updateBrush(event, false) }}
        onPointerUp={event => { if (picking) updateBrush(event, true) }}
        onPointerCancel={() => { anchor.current = null; setDraft(null) }}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return
          if (event.key === '+' || event.key === '=') changeZoom(.5)
          else if (event.key === '-') changeZoom(2)
          else if (event.key === 'ArrowLeft') pan(-1)
          else if (event.key === 'ArrowRight') pan(1)
          else return
          event.preventDefault()
        }} tabIndex={0}>
        {eras.map(era => {
          const left = Math.max(12, x(era.range[0]))
          const right = Math.min(width - 12, x(era.range[1] + 1))
          if (right <= left) return null
          return <g key={era.id} className="era-band" onClick={() => {
            if (!picking) choosePeriod(era.range)
          }}>
            <title>{era.name} · {formatRange(era.range)}</title>
            <rect x={left} y="0" height={AXIS} width={right - left} fill={era.color} fillOpacity=".095" pointerEvents="none"/>
            <rect x={left} y="0" height="23" width={right - left} fill={era.color} fillOpacity=".15"/>
            <line x1={left} x2={right} y1="0.5" y2="0.5" stroke={era.color} strokeOpacity=".7"/>
            {right - left > Math.max(50, era.short.length * 5.7 + 10) &&
              <text x={left + 9} y="15" className="era-label" fill={era.color}>{era.short}</text>}
          </g>
        })}
        {ticks.map(tick => <g className="tick" key={tick} pointerEvents="none">
          <line x1={x(tick)} x2={x(tick)} y1="23" y2={AXIS + 5}/>
          <text x={Math.max(28, Math.min(width - 28, x(tick)))} y="144" textAnchor="middle">{formatYear(tick)}</text>
        </g>)}
        <path d={`M12,${AXIS} H${width - 12}`} stroke="#526080"/>
        {visibleRange && <rect x={Math.max(12, Math.min(width - 12, x(mode === 'period' ? visibleRange[0] : extent[0])))}
          y="0" height={AXIS} width={Math.max(2, Math.min(width - 12, x(visibleRange[1])) - Math.max(12, x(mode === 'period' ? visibleRange[0] : extent[0])))}
          className="selection-band" pointerEvents="none"/>}
        {playback && <g pointerEvents="none" aria-hidden="true">
          <rect x={x(frameStart(playback, centuries))} width={Math.max(1, x(playback.year) - x(frameStart(playback, centuries)))}
            y="23" height={AXIS - 23} className="playback-trail"/>
          <line x1={x(playback.year)} x2={x(playback.year)} y1="23" y2={AXIS + 5} className="playback-cursor"/>
          <circle cx={x(playback.year)} cy={AXIS} r="3" className="playback-cursor-tip"/>
        </g>}
        {!playback && selectedId && selectedDate >= domain[0] && selectedDate <= domain[1] && <g pointerEvents="none">
          <path d={`M${x(selectedDate)},23 V${AXIS + 6}`} className="time-cursor"/>
          <path d={`M${x(selectedDate) - 4},${AXIS} l4,-5 l4,5 l-4,5 z`} fill="#dcffa7"/>
        </g>}
        {groups.map(group => {
          const item = group.items[0]
          const active = selectedId === item.entity.id
          const highlight = !!spotlight(item.entity.id)
          const color = active || highlight ? '#dcffa7' : markerColor(item.entity.kind)
          const count = group.items.length
          const ahead = playback && group.items.every(({ date }) => date.range[0] > playback.year || (centuries && date.range[1] < frameStart(playback, true)))
          const label = count === 1 ? item.entity.name : `${count} events near ${formatYear(Math.round(dateOf(item)))}`
          const open = (fromKeyboard = false) => {
            if (picking) return
            if (count === 1) choose(item, fromKeyboard)
            else {
              if (fromKeyboard && expanded === group.items) firstOverflowEntry.current?.focus()
              else focusOverflow.current = fromKeyboard
              stopPlayback()
              setExpanded(group.items)
            }
          }
          return <g key={item.entity.id + ':' + item.index} className={ahead ? 'timeline-item upcoming' : 'timeline-item'}
            role="button" aria-label={label} tabIndex={picking ? -1 : 0}
            onClick={() => open()} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(true) } }}>
            <title>{count === 1 ? `${label} · ${formatDate(item.date)}` : label}</title>
            <rect className="timeline-hit" x={group.left - 9} y={group.y - 9}
              width={Math.max(20, group.right - group.left + 18)} height="18" fill="transparent"/>
            {group.end > group.x + 5 && count === 1 && <line x1={group.x} x2={group.end} y1={group.y} y2={group.y}
              stroke={color} strokeOpacity={active ? 1 : .65} strokeWidth={active ? 3 : 2} />}
            <circle cx={group.x} cy={group.y} r={count > 1 ? 8 : active || highlight ? 4.5 : 3} fill={count > 1 ? '#232b4b' : color}
              stroke={color} strokeWidth={count > 1 || active ? 1 : 0}/>
            {count > 1 && <text x={group.x} y={group.y + 3} textAnchor="middle" className="timeline-count">···</text>}
            {group.label && count === 1 && <text x={group.x + (group.labelBefore ? -9 : 9)} y={group.y + 3}
              textAnchor={group.labelBefore ? 'end' : 'start'} className={active || highlight ? 'timeline-label selected-label' : 'timeline-label'}>
              {group.label}</text>}
          </g>
        })}
      </svg>
    </div>
    {expanded.length > 0 && <div className="timeline-overflow">
      <div className="map-choices-title"><strong>{expanded.length} timeline entries</strong><button aria-label="Close timeline entries" onClick={event => {
        setExpanded([])
        if (event.detail === 0) svgRef.current?.focus()
      }}><X size={15}/></button></div>
      <div className="map-choices-scroll">{[...expanded].sort((a, b) => dateOf(a) - dateOf(b)).map((item, index) =>
        <button key={item.entity.id + item.index} ref={index === 0 ? firstOverflowEntry : undefined}
          onClick={event => choose(item, event.detail === 0)}><i style={{ background: markerColor(item.entity.kind) }}/>
          <span>{item.entity.name}<small>{formatDate(item.date)}</small></span></button>)}</div>
    </div>}
    <div className="timeline-foot">
      <span>Drag to pan <b>·</b> Scroll to zoom</span>
      <button onClick={() => { setDomain(extent); setExpanded([]) }}>Full timeline</button>
    </div>
  </section>
}

