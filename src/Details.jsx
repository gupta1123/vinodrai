import { hiddenField } from './ui/machineDisplay'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { Select } from './ui/Pickers'
import { Metrics } from './ui/Monitoring'
import { Table, Drawer } from './ui/Controls'
import { duration, words, localTime } from './ui/format'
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
  documents: ['Resources', Files],
  settings: ['Settings', Settings2],
  machines: ['Machines', Factory],
  users: ['Users', Users],
  locations: ['Locations', Factory],
  activity: ['Activity', History],
}
const groups = [
  ['Operations', ['overview', 'production', 'recipes', 'planning', 'energy', 'maintenance']],
  ['Service', ['breakdowns', 'support', 'documents']],
  [
    'History & reports',
    ['locations', 'users', 'machines', 'activity', 'events', 'audit-logs', 'exports', 'settings'],
  ],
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

  const [limit, limitTo] = useState(5)
  const bar = useRef(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const w = entry.contentRect.width
      limitTo(w >= 900 ? 6 : w >= 760 ? 5 : w >= 610 ? 4 : w >= 480 ? 3 : 2)
    })
    observer.observe(bar.current)
    return () => observer.disconnect()
  }, [])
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
          <Menu.Root modal={false}>
            <Menu.Trigger className={other ? 'selected' : ''}>
              {other ? (
                <TabName id={current} />
              ) : (
                <>
                  <Ellipsis />
                  More
                </>
              )}
              <ChevronDown />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Content
                className="sc-popup"
                align="end"
                sideOffset={4}
                collisionPadding={8}
                loop
              >
                {groups.map(([label, ids]) => {
                  const visible = ids.filter((id) => more.includes(id))
                  return visible.length ? (
                    <Menu.Group key={label}>
                      <Menu.Label className="sc-label">{label}</Menu.Label>
                      {visible.map((id) => (
                        <Menu.Item asChild key={id} className="sc-item">
                          {link(id, true)}
                        </Menu.Item>
                      ))}
                    </Menu.Group>
                  ) : null
                })}
              </Menu.Content>
            </Menu.Portal>
          </Menu.Root>
          <div className="choose-section">
            <Select
              aria-label={tabs.includes('machines') ? 'Customer section' : 'Machine section'}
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
            </Select>
          </div>
        </>
      )}
    </div>
  )
}

export const title = (k) =>
  ({
    recipe_name: 'Recipe',
    latest_snapshot: 'Latest readings',
    current_recipe_name: 'Current recipe',
    major_axis_rpm: 'Major axis (rpm)',
    minor_axis_rpm: 'Minor axis (rpm)',
    today_production_count: 'Produced today',
    stale_threshold_seconds: 'Data freshness limit (seconds)',
    ack_at: 'Acknowledged',
    active_at: 'Started',
    inactive_at: 'Ended',
    raw_payload_json: 'Technical payload',
    dedup_key: 'Event identifier',
    troubleshooting_doc_id: 'Guide reference',
    meter_type: 'Meter',
    gas_lpg: 'LPG',
    natural_gas:'Natural gas',
    productive_sec: 'Production time',
    downtime_sec: 'Downtime',
    planned_recipe_name: 'Planned recipe',
    is_active: 'Active',
    run_status: 'Operation',
    org_id: 'Organisation ID',
    cluster_base_url: 'Cluster URL',
    auth_type: 'Authentication',
    parameters_json: 'Recipe parameters',
    total_production_count: 'Total output',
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
const privateField = (k, value) =>
  hiddenField(k, value) ||
  [
    'pagination',
    'download_url',
    'object_path',
    'id',
    'machine_id',
    'tenant_id',
    'model_id',
  ].includes(k)
const columnsBySection = {
  history: ['captured_at', 'recipe_name', 'oven_temp_c', 'major_axis_rpm', 'minor_axis_rpm'],
  series: ['bucket', 'meter_type', 'value', 'unit'],
  production: [
    'cycle_started_at',
    'recipe_name',
    'production_count',
    'productive_sec',
    'downtime_sec',
  ],
  planning: ['plan_date', 'planned_recipe_name', 'planned_quantity', 'actual_quantity', 'variance'],
  maintenance: ['title', 'record_type', 'due_at', 'completed_at', 'status'],
  audit: ['created_at', 'action', 'entity_type', 'actor_name'],
}
const formatEnergy = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 })
const energyValue = (value) => typeof value === 'number' ? formatEnergy.format(value) : value
function RecordTable({ rows, render, section }) {
  const [record, select] = useState(null)
  const fields = columnsBySection[section] || [
    'name',
    'title',
    'created_at',
    'status',
    'description',
  ]
  const keys = fields.filter((k) => rows.some((r) => r[k] != null))
  const cell = (r, k) =>
    k.endsWith('_sec')
      ? duration(r[k])
      : ['record_type', 'status', 'action'].includes(k)
        ? words(r[k])
        : section === 'series' && k === 'value'
          ? render(energyValue(r[k]))
          : render(r[k])
  return (
    <>
      <Table
        caption={title(section)}
        items={rows}
        columns={[
          ...(keys.length
            ? keys.map((k) => [k === 'bucket' ? 'Period' : title(k), (r) => cell(r, k)])
            : [['Record', (r) => r.title || r.name || r.action || 'View record']]),
          [
            'Details',
            (r) => (
              <button type="button" className="text-link" onClick={() => select(r)}>
                View
              </button>
            ),
          ],
        ]}
      />
      {record && (
        <Drawer title="Record details" close={() => select(null)}>
          <div className="fields">
            {render(section === 'series' ? { ...record, value: energyValue(record.value) } : record)}
          </div>
        </Drawer>
      )}
    </>
  )
}
function Trend({ rows, field, label, time }) {
  const series = rows
    .filter(
      (r) =>
        r[field] != null &&
        Number.isFinite(Number(r[field])) &&
        Number.isFinite(Date.parse(r[time])),
    )
    .sort((a, b) => Date.parse(a[time]) - Date.parse(b[time]))
    .slice(-24)
  if (series.length < 2) return null
  const peak = Math.max(1, ...series.map((r) => Number(r[field])))
  return (
    <figure className="trend">
      <figcaption>
        {label} · {series.length} most recent readings loaded
      </figcaption>
      <div>
        {series.map((r, i) => {
          const text = localTime(r[time]) + ' · ' + (field === 'value' ? energyValue(r[field]) : r[field])
          return (
            <span
              key={i}
              tabIndex={0}
              aria-label={text}
              data-reading={text}
              style={{
                height: Math.max(2, (100 * Number(r[field])) / peak) + '%',
              }}
            />
          )
        })}
      </div>
      <small>
        {localTime(series[0][time])} – {localTime(series.at(-1)[time])}
      </small>
    </figure>
  )
}
function Charts({ rows, section }) {
  if (section === 'production')
    return (
      <Trend
        rows={rows}
        field="production_count"
        label="Output per cycle"
        time="cycle_started_at"
      />
    )
  if (section !== 'series') return null
  return [...new Set(rows.map((r) => r.meter_type))].map((m) => {
    const group = rows.filter((r) => r.meter_type === m)
    return (
      <Trend
        key={m}
        rows={group}
        field="value"
        label={words(m) + ' (' + (group[0].unit || 'units') + ')'}
        time="bucket"
      />
    )
  })
}
// Keep values from the detail endpoint whenever they differ from the directory.
function uniqueFields(record, summary) {
  return Object.fromEntries(
    Object.entries(record).filter(
      ([k, v]) => !privateField(k, v) && (!Object.hasOwn(summary, k) || summary[k] !== v),
    ),
  )
}
export function Sections({ value, render, summary = {}, heading = 'Details', moduleName }) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return render(value)
  const simple = {},
    blocks = []
  for (const [key, raw] of Object.entries(uniqueFields(value, summary))) {
    if (key === 'granularity' && moduleName === 'energy') continue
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
        const section = k === 'data' ? moduleName || k : k
        const table =
          Array.isArray(v) &&
          v.length &&
          v.every((row) => row && typeof row === 'object' && !Array.isArray(row))
        return (
          <section key={k} className="card detail-block">
            <h3>
              <Icon />
              {k === 'data' && moduleName
                ? title(moduleName)
                : k === 'series' && Array.isArray(v)
                  ? 'Readings'
                  : k
                    ? title(k)
                    : heading}
            </h3>
            {k === 'summary' && moduleName === 'production' ? (
              <Metrics
                items={[
                  ['Cycles', v.total_cycles],
                  ['Output', v.total_production_count],
                  ['Production time', duration(v.productive_sec)],
                  ['Downtime', duration(v.downtime_sec)],
                ]}
              />
            ) : k === 'summary' && moduleName === 'energy' ? (
              <Metrics
                items={Object.entries(v).map(([field, n]) => [
                  title(field),
                  energyValue(n),
                  value.series?.find((r) => r.meter_type?.toLowerCase() === field)?.unit,
                ])}
              />
            ) : table ? (
              <>
                <Charts rows={v} section={section} />
                <RecordTable rows={v} render={render} section={section} />
              </>
            ) : Array.isArray(v) && !v.length ? (
              <div className="empty">No records for these filters.</div>
            ) : (
              render(v)
            )}
          </section>
        )
      })}
    </div>
  )
}
