import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, ChevronRight, TriangleAlert, Download } from 'lucide-react'
import { Button, Drawer, Table, CopyValue } from './Controls'
import { connection, localTime, duration, words, issue, summaryFaults } from './format'

export function State({ value }) {
  const label = words(value)
  const style = ['Online', 'Running', 'Resolved', 'Completed'].includes(label)
    ? 'good'
    : ['Critical', 'Failed', 'Offline'].includes(label)
      ? 'bad'
      : ['Stale', 'Warning', 'Active'].includes(label)
        ? 'warn'
        : ''
  return <span className={'signal ' + style}>{label === 'Stale' ? 'Outdated data' : label}</span>
}
export function Faults({ m, allowed = true }) {
  const n = m.active_breakdown_count
  if (n == null) return <span className="subtle">Unknown</span>
  if (!n) return '0'
  const text = (
    <>
      <TriangleAlert />
      {n} active
    </>
  )
  return allowed ? (
    <Link className="incident" to={'/machines/' + m.id + '?tab=breakdowns&active=true'}>
      {text}
    </Link>
  ) : (
    <span className="incident">{text}</span>
  )
}
export function Metrics({ items }) {
  return (
    <dl className="meters">
      {items.map(([name, value, unit, to]) => {
        const content = (
          <>
            <dt>
              {name}
              {to && <ArrowUpRight />}
            </dt>
            <dd>
              {value ?? '—'} {value != null && unit && <small>{unit}</small>}
            </dd>
          </>
        )
        return (
          <div key={name} className={to === '/breakdowns' && value > 0 ? 'open-faults' : ''}>
            {to ? <Link to={to}>{content}</Link> : content}
          </div>
        )
      })}
    </dl>
  )
}
export function Fleet({ data, units, children }) {
  const mismatch =
    data.active_breakdowns != null &&
    data.active_breakdowns !==
      summaryFaults(units.filter((m) => !m.status || m.status === 'ACTIVE'))
  const affected = units
    .filter((m) => !m.status || m.status === 'ACTIVE')
    .filter(issue)
    .sort((a, b) => (b.active_breakdown_count || 0) - (a.active_breakdown_count || 0))
  return (
    <div className="stack">
      <div className="between muted-line">
        <span>
          {data.active_buyers ?? '—'} active customers · {data.total_buyers ?? '—'} total
        </span>
        <span>Fleet totals as of {localTime(data.last_updated_at)}</span>
      </div>
      <Metrics
        items={[
          ['Machines', data.total_machines ?? data.machines, null, '/machines'],
          ['Online', data.online_machines ?? data.online, null, '/machines?state=Online'],
          ['Offline', data.offline_machines, null, '/machines?state=Offline'],
          ['Outdated data', data.stale_machines, null, '/machines?state=Stale'],
          ['Sync errors', data.machines_with_sync_errors, null, '/machines?state=Failed'],
          ['Active breakdowns', data.active_breakdowns, null, '/breakdowns'],
        ]}
      />
      {mismatch && (
        <div role="status" className="attention">
          The machine list and fleet total differ. Refresh the fleet or check the active breakdowns.
          <Link to="/breakdowns">
            View breakdowns <ChevronRight />
          </Link>
        </div>
      )}
      <section className="card fleet-issues">
        <div className="section-title">
          <h2>{affected.length ? 'Needs attention' : 'Machine status'}</h2>
          <Link to="/machines">
            All machines <ChevronRight />
          </Link>
        </div>
        {affected.length ? (
          children(affected)
        ) : units.length ? (
          children(units.slice(0, 5))
        ) : (
          <div className="empty">No machines registered.</div>
        )}
      </section>
    </div>
  )
}
export function Readings({ data, m, canInvestigate, details }) {
  const d = { ...m, ...data.machine, ...data }
  const snapshot = d.latest_snapshot || d.live_snapshot || d.snapshot || {}
  const {
    latest_snapshot,
    snapshot: raw,
    live_snapshot,
    machine,
    active_breakdown_count,
    connectivity_status,
    run_status,
    last_seen_at,
    stale_threshold_seconds,
    ...other
  } = { ...data.machine, ...data }
  const fault = d.active_breakdown_count
  return (
    <div className="stack">
      {fault > 0 && (
        <div className="attention">
          <TriangleAlert />
          <strong>
            {fault} active breakdown{fault === 1 ? '' : 's'}
          </strong>
          {canInvestigate && (
            <Link to="?tab=breakdowns&active=true">
              Investigate <ChevronRight />
            </Link>
          )}
        </div>
      )}
      <section className="card readings">
        <div className="section-title">
          <h2>Latest readings</h2>
          <span>Last seen · {localTime(d.last_seen_at)}</span>
        </div>
        {(connection(d) === 'Stale' || connection(d) === 'Offline') && (
          <p className="read-status warn">
            These readings may no longer reflect current operation.
          </p>
        )}
        {Object.keys(snapshot).length ? (
          <Metrics
            items={[
              ['Oven temperature', snapshot.oven_temp_c, '°C'],
              ['Major axis', snapshot.major_axis_rpm, 'rpm'],
              ['Minor axis', snapshot.minor_axis_rpm, 'rpm'],
              ['Produced today', snapshot.today_production_count ?? d.today_production_count],
              ['Current recipe', snapshot.current_recipe_name],
            ]}
          />
        ) : (
          <div className="empty">No readings received yet.</div>
        )}
      </section>
      <details className="card disclosure">
        <summary>Machine specifications and diagnostics</summary>
        {stale_threshold_seconds != null && (
          <p>Readings are marked outdated after {duration(stale_threshold_seconds)}.</p>
        )}
        {details({
          ...other,
          ...(Object.keys(snapshot).length ? { snapshot } : {}),
        })}
      </details>
    </div>
  )
}

export function EventLog({ result, lookup, customer, global, render, download, breakdowns }) {
  const [item, select] = useState(null)
  const records = result.data || []
  const unit = (r) => lookup(r.machine_id || r.machines?.id)
  const name = (r) =>
    unit(r)?.nickname || r.machines?.serial_number || unit(r)?.code || 'Machine unavailable'
  const columns = [
    [
      'Event',
      (r) => (
        <button className="event-open" onClick={() => select(r)}>
          <b>{r.description || words(r.event_type)}</b>
          {(r.fault_code || r.description) && <small>{r.fault_code || words(r.event_type)}</small>}
        </button>
      ),
    ],
    ...(global
      ? [
          [
            'Machine',
            (r) => (
              <>
                {unit(r) ? (
                  <Link
                    title={name(r)}
                    className="text-link event-machine"
                    to={'/machines/' + unit(r).id}
                  >
                    {name(r)}
                  </Link>
                ) : (
                  name(r)
                )}
                <small title={customer(unit(r)?.customer)?.name} className="event-owner">
                  {customer(unit(r)?.customer)?.name}
                </small>
              </>
            ),
          ],
        ]
      : []),
    ['Severity', (r) => <State value={r.severity} />],
    ['Status', (r) => <State value={r.state} />],
    ['Started', (r) => localTime(r.active_at)],
    [
      'Downtime',
      (r) =>
        r.downtime_sec != null
          ? duration(r.downtime_sec)
          : r.state === 'ACTIVE' && r.event_type === 'BREAKDOWN'
            ? 'Ongoing'
            : '—',
    ],
    [
      'Details',
      (r) => (
        <button
          className="icon"
          aria-label={'Inspect ' + (r.fault_code || words(r.event_type))}
          onClick={() => select(r)}
        >
          <ChevronRight />
        </button>
      ),
    ],
  ]
  return (
    <div className="stack">
      {result.active_count != null && (
        <Metrics
          items={[
            ['Active on this machine', result.active_count],
            ['Filtered downtime', duration(result.total_downtime_sec)],
          ]}
        />
      )}
      <section className="card">
        <Table
          columns={columns}
          caption={breakdowns ? 'Breakdowns' : 'Events'}
          items={records}
          empty={'No ' + (breakdowns ? 'breakdowns' : 'events') + ' match these filters.'}
        />
      </section>
      {item && (
        <Drawer title={item.description || words(item.event_type)} close={() => select(null)}>
          <div className="fields">
            {unit(item) && <strong>{customer(unit(item)?.customer)?.name}</strong>}
            <div className="read-status">
              <State value={item.severity} />
              <State value={item.state} />
            </div>
            {unit(item) && (
              <Link className="text-link" to={'/machines/' + unit(item).id}>
                {name(item)} <ArrowUpRight />
              </Link>
            )}
            {render({
              fault_code: item.fault_code,
              alarm_group: item.alarm_group,
              active_at: item.active_at,
              ack_at: item.ack_at,
              inactive_at: item.inactive_at,
              downtime: duration(item.downtime_sec),
            })}
            {item.troubleshooting_doc_id && download && (
              <Button icon={Download} onClick={() => download(item.troubleshooting_doc_id)}>
                Troubleshooting guide
              </Button>
            )}
            <details>
              <summary>Technical details</summary>
              {render(item)}
            </details>
          </div>
        </Drawer>
      )}
    </div>
  )
}

export function MachineList({ units, customer, showOwner, canAccess, actions }) {
  return (
    <Table
      caption="Machines"
      items={units}
      empty="No machines match this view."
      columns={[
        [
          'Machine',
          (m) => (
            <>
              {m.modelThumb && (
                <img className="model-icon" loading="lazy" alt="" src={m.modelThumb} />
              )}
              <Link className="unit-link" to={'/machines/' + m.id}>
                {m.nickname || m.code}
              </Link>
              <small>
                {m.modelName}
                {m.needsModel ? ' · Needs model' : ''}
                {m.status === 'DEACTIVATED' ? ' · Inactive' : ''}{' '}
                {m.nickname && (
                  <>
                    · <CopyValue value={m.code} />
                  </>
                )}
              </small>
            </>
          ),
        ],
        ...(showOwner
          ? [
              [
                'Customer',
                (m) =>
                  customer(m.customer) ? (
                    <Link className="text-link" to={'/customers/' + m.customer}>
                      {customer(m.customer).name}
                    </Link>
                  ) : (
                    m.tenant_name || 'Unassigned'
                  ),
              ],
            ]
          : []),
        [
          'Connection',
          (m) => (
            <>
              <State value={connection(m)} />
              {m.sync_status === 'FAILED' && <small>Sync failed</small>}
            </>
          ),
        ],
        ['Operation', (m) => words(m.run_status || m.run_state)],
        ['Breakdowns', (m) => <Faults m={m} allowed={canAccess(m)} />],
        ['Last seen', (m) => localTime(m.last_seen_at)],
        ...(actions ? [['Actions', actions]] : []),
      ]}
    />
  )
}
