import React, { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  LayoutGrid,
  ChartNoAxesCombined,
  BookOpen,
  CalendarDays,
  Wrench,
  Zap,
  TriangleAlert,
  LifeBuoy,
  Download,
  Activity,
  History,
  Files,
  Settings2,
  Factory,
  Users,
  ChevronDown,
  Check,
  Ellipsis,
  SlidersHorizontal,
  Box,
} from 'lucide-react'
import './details.css'

const items = {
  overview: ['Overview', LayoutGrid],
  production: ['Production', ChartNoAxesCombined],
  recipes: ['Recipes', BookOpen],
  planning: ['Planning', CalendarDays],
  maintenance: ['Maintenance', Wrench],
  energy: ['Energy', Zap],
  breakdowns: ['Breakdowns', TriangleAlert],
  support: ['Support', LifeBuoy],
  exports: ['Exports', Download],
  events: ['Events', Activity],
  'audit-logs': ['Audit logs', History],
  documents: ['Documents', Files],
  settings: ['Settings', Settings2],
  machines: ['Machines', Factory],
  users: ['Users', Users],
}
const groups = [
  ['Operations', ['overview', 'production', 'recipes', 'planning', 'energy', 'maintenance']],
  ['Service', ['breakdowns', 'support', 'documents']],
  ['History & reports', ['events', 'audit-logs', 'exports', 'settings']],
]
function TabName({ id }) {
  const [name, Icon] = items[id]
  return (
    <>
      <Icon />
      {name}
    </>
  )
}
export function DetailNav({ tabs, current, count }) {
  const [params, setParams] = useSearchParams()
  const [expanded, setExpanded] = useState(false)
  const [limit, limitTo] = useState(5)
  const bar = useRef(null),
    trigger = useRef(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      limitTo(w >= 900 ? 6 : w >= 760 ? 5 : w >= 610 ? 4 : w >= 480 ? 3 : 2)
    })
    observer.observe(bar.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!expanded) return
    function outside(e) {
      if (!bar.current?.contains(e.target)) setExpanded(false)
    }
    function escape(e) {
      if (e.key === 'Escape') {
        setExpanded(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [expanded])
  const main = tabs.slice(0, limit),
    more = tabs.slice(limit),
    other = more.includes(current)
  function target(id) {
    const q = new URLSearchParams(params)
    q.set('tab', id)
    return '?' + q
  }
  function link(id, extra = false) {
    return (
      <Link
        key={id}
        to={target(id)}
        preventScrollReset
        aria-current={current === id ? 'page' : undefined}
        onClick={() => {
          setExpanded(false)
          if (extra) trigger.current?.focus()
        }}
      >
        <TabName id={id} />
        {id === 'machines' && <span>{count}</span>}
        {extra && id === current && <Check />}
      </Link>
    )
  }
  return (
    <div ref={bar} className="detail-nav" role="navigation" aria-label="Detail sections">
      {main.map((id) => link(id))}
      {more.length > 0 && (
        <>
          <button
            ref={trigger}
            aria-expanded={expanded}
            aria-controls="more-sections"
            className={other ? 'selected' : ''}
            onClick={() => setExpanded(!expanded)}
          >
            {other ? (
              <TabName id={current} />
            ) : (
              <>
                <Ellipsis />
                More
              </>
            )}
            <ChevronDown />
          </button>
          {expanded && (
            <div id="more-sections" className="more-sections">
              {groups.map(([label, ids]) => {
                const visible = ids.filter((id) => more.includes(id))
                return visible.length ? (
                  <div key={label}>
                    <small>{label}</small>
                    {visible.map((id) => link(id, true))}
                  </div>
                ) : null
              })}
            </div>
          )}
          <label className="choose-section">
            <TabName id={current} />
            <ChevronDown />
            <select
              aria-label="Machine section"
              value={current}
              onChange={(e) => setParams({ tab: e.target.value })}
            >
              {groups.map(([name, ids]) => {
                const visible = ids.filter((k) => tabs.includes(k))
                return visible.length ? (
                  <optgroup label={name} key={name}>
                    {visible.map((k) => (
                      <option key={k} value={k}>
                        {items[k][0]}
                      </option>
                    ))}
                  </optgroup>
                ) : null
              })}
            </select>
          </label>
        </>
      )}
    </div>
  )
}

export const title = (k) =>
  ({
    oven_temp_c: 'Oven temperature (°C)',
    cycle_time_sec: 'Cycle time (s)',
    kwh: 'Energy (kWh)',
    total_downtime_sec: 'Total downtime (s)',
    last_seen_at: 'Last seen',
    snapshot: 'Live readings',
    live_snapshot: 'Live readings',
    live: 'Live readings',
    machine: 'Machine details',
    model_info: 'Model specifications',
    summary: 'Summary',
    data: 'Records',
    current: 'Current recipe',
    history: 'Recipe history',
    sync_state: 'Sync status',
    plc_details: 'PLC details',
  })[k] || k.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase())
const privateField = (k) =>
  /(password|secret|token|api_key|base64|signed_url|photo_url|image_url)/i.test(k) ||
  ['pagination', 'id', 'machine_id', 'tenant_id', 'model_id'].includes(k)
function RecordTable({ rows, render }) {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))].filter((k) => !privateField(k))
  return (
    <div className="history-table" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k}>{title(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {keys.map((k) => (
                <td key={k}>
                  <span className="field-caption" aria-hidden="true">
                    {title(k)}
                  </span>
                  <div>{render(row[k])}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
// Keep values from the detail endpoint whenever they differ from the directory.
function uniqueFields(record, summary) {
  return Object.fromEntries(
    Object.entries(record).filter(
      ([k, v]) => !privateField(k) && (!Object.hasOwn(summary, k) || summary[k] !== v),
    ),
  )
}
export function Sections({ value, render, summary = {}, heading = 'Details' }) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return render(value)
  const simple = {},
    blocks = []
  for (const [key, raw] of Object.entries(uniqueFields(value, summary))) {
    const v = key === 'machine' && raw && typeof raw === 'object' ? uniqueFields(raw, summary) : raw
    if (key === 'machine' && v && !Object.keys(v).length) continue
    if (v && typeof v === 'object') blocks.push([key, v])
    else simple[key] = v
  }
  if (!blocks.length && !Object.keys(simple).length)
    return <div className="card empty">No additional details</div>
  if (Object.keys(simple).length) blocks.unshift(['', simple])
  blocks.sort(([a], [b]) => Number(/^(live|snapshot)/.test(b)) - Number(/^(live|snapshot)/.test(a)))
  return (
    <div className="detail-blocks">
      {blocks.map(([k, v]) => {
        const Icon = /^(snapshot|live)/.test(k)
          ? Activity
          : k === 'model_info'
            ? Box
            : Array.isArray(v)
              ? History
              : SlidersHorizontal
        const table =
          Array.isArray(v) &&
          v.length &&
          v.every((row) => row && typeof row === 'object' && !Array.isArray(row))
        return (
          <section key={k} className="card detail-block">
            <h3>
              <Icon />
              {k === 'series' && Array.isArray(v) ? 'Readings' : k ? title(k) : heading}
            </h3>
            {table ? <RecordTable rows={v} render={render} /> : render(v)}
          </section>
        )
      })}
    </div>
  )
}
