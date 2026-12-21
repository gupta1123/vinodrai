import { LocationFields } from './LocationFields'
import React, { useState, useEffect } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Users,
  Factory,
  KeyRound,
  Copy,
  ArrowDownUp,
  Settings2,
  UserRound,
} from 'lucide-react'
import { Table, Button, Drawer, Tabs, SearchField, ActionMenu } from './Controls'
import { DetailNav } from '../Details'
import { Select } from './Pickers'
import { api } from '../api'
import { summaryFaults, localTime } from './format'
import { permissions } from './AccountForms'
import { warranty } from './machineRules'
const today = () => new Date().toLocaleDateString('sv-SE')
const contains = (q, ...parts) =>
  parts.flat().filter(Boolean).join(' ').toLowerCase().includes(q.trim().toLowerCase())
const role = (u) =>
  u.role === 'CLIENT_ADMIN' ? 'Customer admin' : u.customer_access?.template || 'Customer user'
const where = (c) => [c.city, c.region, c.country].filter(Boolean).join(', ')
const enabled = (u) => u.is_active && !u.customer_access?.pending
const staff = (c) => (c.users || []).filter(enabled)
const admins = (c) => staff(c).filter((u) => u.role === 'CLIENT_ADMIN')
const problems = (c, units) =>
  [
    !units.some((m) => m.status === 'ACTIVE') && 'No active machines',
    c.users && !admins(c).length && 'No active administrator',
    c.users?.some((u) => u.is_active && u.customer_access?.pending) && 'Setup pending',
    staff(c).some(
      (u) =>
        u.role === 'CLIENT_USER' &&
        !u.customer_access?.future_modules?.length &&
        !u.user_machine_permissions?.length,
    ) && 'Unassigned users',
    !c.phone && 'Missing phone',
  ].filter(Boolean)
function Badge({ label }) {
  return (
    <span className="account-state" data-state={label}>
      {label}
    </span>
  )
}
function Filter({ label, values, value, onChange }) {
  return (
    <Select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {[...new Set(values.filter(Boolean))].sort().map((v) => (
        <option key={v} value={v}>
          {v}
        </option>
      ))}
    </Select>
  )
}
export function Customers({ app, Head }) {
  const { customers, machines, edit, model } = app
  const navigate = useNavigate(),
    [params, change] = useSearchParams()
  const get = (k) => params.get(k) || '',
    tab = get('status') || 'all',
    q = get('q')
  function set(k, v) {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    next.delete('page')
    change(next, { replace: true })
  }
  const entries = customers.map((c) => {
    const units = machines.filter((m) => m.customer === c.id)
    return { ...c, units, issues: problems(c, units) }
  })
  const needs = (c) => c.active && c.issues.length
  const matches = entries
    .filter((c) => {
      if (
        (tab === 'attention' && !needs(c)) ||
        (tab === 'active' && !c.active) ||
        (tab === 'inactive' && c.active) ||
        (tab === 'faults' && !summaryFaults(c.units))
      )
        return false
      if (
        (get('country') && c.country !== get('country')) ||
        (get('region') && c.region !== get('region'))
      )
        return false
      if (get('series') && !c.units.some((m) => model(m.model)?.series === get('series')))
        return false
      const filter = get('issue')
      if (
        filter === 'Open breakdowns'
          ? !summaryFaults(c.units)
          : filter === 'Warranty expiring'
            ? !c.units.some(
                (m) =>
                  m.status === 'ACTIVE' && warranty(m.installation, today()) === 'Expires soon',
              )
            : filter && !c.issues.includes(filter)
      )
        return false
      return (
        contains(
          q,
          c.name,
          c.code,
          c.person,
          c.phone,
          c.email,
          where(c),
          c.units.map((m) => m.code),
          c.users?.flatMap((u) => [u.name, u.email, u.username, u.phone]) || [],
        ) ||
        (/^\+?[\d\s()-]+$/.test(q) &&
          !!q.replace(/\D/g, '') &&
          c.phone?.replace(/\D/g, '').includes(q.replace(/\D/g, '')))
      )
    })
    .sort((a, b) => a.name.localeCompare(b.name) * (get('sort') === 'desc' ? -1 : 1))
  const [filters, show] = useState(['issue', 'country', 'region', 'series'].some(get))
  return (
    <>
      <Head title="Customers">
        <Button primary icon={Plus} onClick={() => edit('customers')}>
          Add customer
        </Button>
      </Head>
      <div className="tools account-tools">
        <Tabs
          items={[
            ['all', 'All', entries.length],
            ['active', 'Active'],
            ['inactive', 'Inactive'],
            ['attention', 'Needs attention', entries.filter(needs).length],
          ]}
          value={tab}
          set={(v) => set('status', v)}
        />
        <SearchField
          value={q}
          set={(v) => set('q', v)}
          placeholder="Search customers, users or serial numbers"
        />
        <Button icon={Settings2} aria-pressed={filters} onClick={() => show(!filters)}>
          Filters
        </Button>
        {params.size > 0 && <Button onClick={() => change({}, { replace: true })}>Clear</Button>}
      </div>
      {filters && (
        <div className="tools account-tools">
          {[
            ['country', 'All countries', entries.map((c) => c.country)],
            ['region', 'All states', entries.map((c) => c.region)],
            ['series', 'All series', machines.map((m) => model(m.model)?.series)],
            [
              'issue',
              'Any condition',
              [
                'No active machines',
                'No active administrator',
                'Setup pending',
                'Unassigned users',
                'Missing phone',
                'Warranty expiring',
                'Open breakdowns',
              ],
            ],
          ].map(([k, label, values]) => (
            <Filter
              key={k}
              label={label}
              values={values}
              value={get(k)}
              onChange={(v) => set(k, v)}
            />
          ))}
        </div>
      )}
      <div className="card">
        <Table
          caption="Customer directory"
          items={matches}
          empty={
            entries.length
              ? 'No matching customers. Try another search or clear filters.'
              : 'Add a customer to register their machines.'
          }
          columns={[
            [
              'Customer',
              (c) => (
                <>
                  <Link className="unit-link" to={'/customers/' + c.id}>
                    {c.name}
                  </Link>
                  <small>{[c.code, where(c)].filter(Boolean).join(' · ')}</small>
                </>
              ),
              <button onClick={() => set('sort', get('sort') ? '' : 'desc')}>
                Customer <ArrowDownUp />
              </button>,
            ],
            [
              'Primary contact',
              (c) => (
                <>
                  {c.person}
                  <small>{c.phone || 'No phone'}</small>
                </>
              ),
            ],
            [
              'Machines',
              (c) => (
                <Link className="text-link" to={'/customers/' + c.id + '?tab=machines'}>
                  {c.units.length}
                </Link>
              ),
            ],
            [
              'Users',
              (c) => (
                <Link className="text-link" to={'/customers/' + c.id + '?tab=users'}>
                  {c.users ? staff(c).length : 'View'}
                </Link>
              ),
            ],
            [
              'Status',
              (c) => (
                <>
                  <Badge
                    label={
                      !c.active
                        ? 'Inactive'
                        : (!admins(c).length && c.users) || !c.units.length
                          ? 'Setup'
                          : 'Active'
                    }
                  />
                  {tab === 'attention' && <small>{c.issues.join(' · ')}</small>}
                </>
              ),
            ],
            [
              'Actions',
              (c) => (
                <ActionMenu
                  label={'Actions for ' + c.name}
                  items={[
                    ['Open customer', Users, () => navigate('/customers/' + c.id)],
                    ['Edit customer', Pencil, () => edit('customers', c)],
                    [
                      'Manage users',
                      UserRound,
                      () => navigate('/customers/' + c.id + '?tab=users'),
                    ],
                    ...(c.active
                      ? [['Add machine', Factory, () => edit('machines', { customer: c.id })]]
                      : []),
                  ]}
                />
              ),
            ],
          ]}
        />
      </div>
    </>
  )
}
function Site({ site, c, close, app }) {
  const [busy, set] = useState(false),
    [error, fail] = useState('')
  return (
    <Drawer title={site.id ? 'Edit location' : 'Add location'} close={() => !busy && close()}>
      <form
        className="editor"
        onSubmit={async (e) => {
          e.preventDefault()
          set(true)
          const data = Object.fromEntries(new FormData(e.currentTarget))
          try {
            await api('admin/buyers/' + c.id + '/locations', { ...data, location_id: site.id })
            close()
            app.load().catch(() => app.tell('Saved. Refresh to see changes.'))
          } catch (err) {
            fail(err.message)
          } finally {
            set(false)
          }
        }}
      >
        <div className="fields">
          <LocationFields initial={{ country: site.country ?? c.country, region: site.region ?? c.region, city: site.city ?? c.city }} />
          {Object.entries({
            name: 'Factory name',
            address: 'Street address',
            contact: 'Factory contact',
            timezone: 'Time zone',
          }).map(([k, v]) => (
            <label key={k}>
              {v}
              <input
                required={k === 'name'}
                name={k}
                maxLength={k === 'name' ? 100 : 200}
                defaultValue={site[k] ?? ''}
                placeholder={k === 'timezone' ? 'Asia/Kolkata' : ''}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <footer>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" primary disabled={busy}>
            Save location
          </Button>
        </footer>
      </form>
    </Drawer>
  )
}
function Activity({ id }) {
  const [page, set] = useState(1),
    [result, show] = useState(null)
  useEffect(() => {
    let live = true
    show(null)
    api('admin/buyers/' + id + '/activity?page=' + page)
      .then((r) => live && show(r))
      .catch((e) => live && show({ error: e.message }))
    return () => {
      live = false
    }
  }, [page, id])
  if (!result) return <p>Loading activity…</p>
  if (result.error) return <p role="alert">{result.error}</p>
  return (
    <div className="card account-box">
      {!result.data.length && <p>New account changes will appear here.</p>}
      {result.data.map((r) => (
        <div key={r.id} className="account-event">
          <strong>{r.description}</strong>
          <small>{[r.actor, localTime(r.created_at)].filter(Boolean).join(' · ')}</small>
        </div>
      ))}
      {result.pages > 1 && (
        <div className="tools">
          <Button disabled={page === 1} onClick={() => set(page - 1)}>
            Previous
          </Button>
          {page} / {result.pages}
          <Button disabled={page === result.pages} onClick={() => set(page + 1)}>
            Next
          </Button>
        </div>
      )}
    </div>
  )
}
function Info({ fields }) {
  return (
    <dl className="account-info">
      {fields
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
    </dl>
  )
}
function Team({ c, app, units }) {
  const [q, search] = useState(''),
    [filter, setFilter] = useState(''),
    [user, open] = useState(null)
  const reset = (u) => app.edit('resetLogin', u)
  const rows = (c.users || []).filter(
    (u) => contains(q, u.name, u.username, u.email, u.phone) && (!filter || filter === role(u)),
  )
  const state = (u) =>
    !u.is_active ? 'Inactive' : u.customer_access?.pending ? 'Pending' : 'Active'
  const eligible = units.filter((m) => m.status === 'ACTIVE')
  const count = (u) =>
    u.role === 'CLIENT_ADMIN' || u.customer_access?.future_modules?.length
      ? 'All machines'
      : (u.user_machine_permissions?.filter((g) => eligible.some((m) => m.id === g.machine_id))
          .length || 0) +
        ' of ' +
        eligible.length
  const access = (u) => app.edit('permissions', u),
    edit = (u) => app.edit('users', u)
  function select(u) {
    open(u)
  }
  async function copy(v) {
    try {
      await navigator.clipboard.writeText(v)
      app.tell('Copied')
    } catch {
      app.tell('Clipboard unavailable. Select the text to copy.')
    }
  }
  return (
    <>
      <div className="tools">
        <SearchField value={q} set={search} placeholder="Search name, username or phone" />
        <Filter label="All roles" values={c.users.map(role)} value={filter} onChange={setFilter} />
      </div>
      <div className="card">
        <Table
          caption="Customer users"
          items={rows}
          empty={
            c.users.length ? 'No matching users.' : 'Add an administrator to enable mobile access.'
          }
          columns={[
            [
              'User',
              (u) => (
                <>
                  <button className="unit-link" onClick={() => select(u)}>
                    {u.name}
                  </button>
                  <small>{u.username ? '@' + u.username : u.email}</small>
                </>
              ),
            ],
            ['Role', role],
            ['Machines', count],
            ['Status', (u) => <Badge label={state(u)} />],
            [
              'Actions',
              (u) => (
                <ActionMenu
                  label={'Actions for ' + u.name}
                  items={[
                    ['View user', UserRound, () => select(u)],
                    ['Copy login', Copy, () => copy(u.username || u.email)],
                    ...(c.active
                      ? [
                          ['Edit user', Pencil, () => edit(u)],
                          ...(u.role === 'CLIENT_USER'
                            ? [['Manage access', Settings2, () => access(u)]]
                            : []),
                          ...(u.is_active ? [['Reset password', KeyRound, () => reset(u)]] : []),
                        ]
                      : []),
                  ]}
                />
              ),
            ],
          ]}
        />
      </div>
      {user && (
        <Drawer title={user.name} close={() => select(null)}>
          <div className="account-box member-view">
            <Badge label={state(user)} />
            <Info
              fields={[
                ['Role', role(user)],
                ['Username', user.username],
                ['Email', user.email],
                ['Mobile', user.phone],
                [
                  'Last login',
                  user.customer_access?.last_login && localTime(user.customer_access.last_login),
                ],
                ['Machines', count(user)],
              ]}
            />
            {user.role === 'CLIENT_USER' &&
              user.user_machine_permissions?.map((g) => (
                <div className="account-event" key={g.machine_id}>
                  <strong>
                    {units.find((m) => m.id === g.machine_id)?.code || 'Unavailable machine'}
                  </strong>
                  <small>{g.allowed_modules.map((k) => permissions[k]).join(' · ')}</small>
                </div>
              ))}
            {c.active && user.is_active && (
              <Button
                onClick={() => {
                  select(null)
                  reset(user)
                }}
              >
                Reset password
              </Button>
            )}
          </div>
          <footer>
            {c.active && (
              <>
                <Button
                  onClick={() => {
                    select(null)
                    edit(user)
                  }}
                >
                  Edit user
                </Button>
                {user.role === 'CLIENT_USER' && (
                  <Button
                    primary
                    onClick={() => {
                      select(null)
                      access(user)
                    }}
                  >
                    Manage access
                  </Button>
                )}
              </>
            )}
          </footer>
        </Drawer>
      )}
    </>
  )
}

export function Customer({ app, Head, Directory, UsersList }) {
  const { id } = useParams(),
    [params] = useSearchParams(),
    [site, open] = useState(null),
    [q, search] = useState('')
  const c = app.customer(id)
  if (!c) return <p>Customer unavailable.</p>
  const units = app.machines.filter((m) => m.customer === id),
    sites = c.customer_locations || []
  const tabs = [
    'overview',
    'machines',
    'users',
    ...(app.accountsReady ? ['locations', 'activity'] : []),
  ]
  const tab = tabs.includes(params.get('tab')) ? params.get('tab') : 'overview'
  const issues = problems(c, units)
  function addUser(admin = false) {
    app.edit('users', { tenant_id: id, role: admin ? 'CLIENT_ADMIN' : 'CLIENT_USER' })
  }
  function addMachine() {
    app.edit('machines', { customer: id })
  }
  const activeUnits = units.filter((m) => m.status === 'ACTIVE')
  const faults = summaryFaults(activeUnits),
    due = activeUnits.reduce((n, m) => n + (m.overdue_maintenance_count || 0), 0)
  return (
    <>
      <Head title={c.name}>
        <Button icon={Pencil} onClick={() => app.edit('customers', c)}>
          Edit customer
        </Button>
        {c.active && tab === 'machines' && (
          <Button icon={Plus} primary onClick={addMachine}>
            Add machine
          </Button>
        )}
        {c.active && tab === 'users' && c.users && (
          <Button icon={Plus} primary onClick={() => addUser(!admins(c).length)}>
            Add user
          </Button>
        )}
        {c.active && tab === 'locations' && (
          <Button icon={Plus} primary onClick={() => open({})}>
            Add location
          </Button>
        )}
      </Head>
      <div className="card account-identity">
        <div className="company-meta">
          <Badge label={c.active ? 'Active' : 'Inactive'} />
          {[c.code, where(c)].filter(Boolean).join(' · ')}
        </div>
        <Info
          fields={[
            ['Primary contact', c.person],
            ['Mobile', c.phone || '—'],
            ['Company email', c.email || '—'],
          ]}
        />
        <DetailNav tabs={tabs} current={tab} count={units.length} />
      </div>
      {!c.active && (
        <p className="simulation-note">
          Customer access is suspended. Individual account settings are retained.
        </p>
      )}
      {tab === 'overview' && (
        <>
          {c.active && issues.length > 0 && (
            <section className="card account-box account-next">
              <div>
                <h3>Needs attention</h3>
                <small>{issues.join(' · ')}</small>
              </div>
              {!c.phone && <Button onClick={() => app.edit('customers', c)}>Add phone</Button>}
              {c.users &&
              !admins(c).length &&
              !c.users.some((u) => u.role === 'CLIENT_ADMIN' && u.is_active) ? (
                <Button onClick={() => addUser(true)}>Add administrator</Button>
              ) : (
                <Link className="text-link" to="?tab=users">
                  Review users
                </Link>
              )}
              {!units.length && (
                <Button primary onClick={addMachine}>
                  Register first machine
                </Button>
              )}
            </section>
          )}
          <div className="account-grid">
            <section className="card account-box">
              <h3>Company details</h3>
              <Info
                fields={[
                  ['Customer since', c.created_at?.slice(0, 10)],
                  ['Office phone', c.company_phone],
                  ['Contact role', c.designation],
                  ['WhatsApp', c.whatsapp || c.phone],
                  ['Address', [c.address, where(c), c.postal_code].filter(Boolean).join(', ')],
                  ['Tax ID', c.tax_id],
                  ['Internal notes', c.notes],
                ]}
              />
            </section>
            <section className="card account-box">
              <h3>Access</h3>
              <Info
                fields={[
                  [
                    'Administrators',
                    admins(c)
                      .map((u) => u.name)
                      .join(', ') || '—',
                  ],
                  ['Active users', c.users ? staff(c).length : '—'],
                  ['Pending setup', c.users?.filter((u) => u.customer_access?.pending).length],
                ]}
              />
              <Link className="text-link" to="?tab=users">
                Manage users
              </Link>
            </section>
            <section className="card account-box">
              <h3>Machines</h3>
              <Info
                fields={[
                  ['Registered', units.length],
                  ['Active', units.filter((m) => m.status === 'ACTIVE').length],
                  [
                    'Under warranty',
                    activeUnits.filter((m) =>
                      ['In warranty', 'Expires soon'].includes(warranty(m.installation, today())),
                    ).length,
                  ],
                ]}
              />
              <Link className="text-link" to="?tab=machines">
                View machines
              </Link>
            </section>
            <section className="card account-box">
              <h3>Service</h3>
              <Info
                fields={[
                  [
                    'Open breakdowns',
                    units.some((m) => m.active_breakdown_count == null && m.status === 'ACTIVE')
                      ? 'Unknown'
                      : faults,
                  ],
                  [
                    'Overdue maintenance',
                    activeUnits.some((m) => m.overdue_maintenance_count == null) ? 'Unknown' : due,
                  ],
                  [
                    'Warranty expiring in 30 days',
                    activeUnits.filter((m) => warranty(m.installation, today()) === 'Expires soon')
                      .length,
                  ],
                ]}
              />
              <Link className="text-link" to={'/breakdowns?tenant_id=' + id}>
                View breakdowns
              </Link>
            </section>
          </div>
        </>
      )}
      {tab === 'machines' && (
        <>
          <div className="tools">
            <SearchField value={q} set={search} placeholder="Search serial, model or factory" />
          </div>
          <div className="card">
            <Directory
              owner
              units={units.filter((m) =>
                contains(
                  q,
                  m.code,
                  m.nickname,
                  m.modelName,
                  m.installation?.location,
                  sites.find((s) => s.id === m.installation?.location_id)?.name,
                ),
              )}
            />
          </div>
        </>
      )}
      {tab === 'users' && (c.users ? <Team {...{ app, c, units }} /> : <UsersList buyer={id} />)}
      {tab === 'locations' && (
        <div className="card">
          <Table
            caption="Locations"
            items={sites}
            empty="Add a factory to group machines by site."
            columns={[
              [
                'Factory',
                (s) => (
                  <>
                    {s.name}
                    <small>{[s.address, where(s)].filter(Boolean).join(', ')}</small>
                  </>
                ),
              ],
              ['Contact', (s) => s.contact || '—'],
              ['Time zone', (s) => s.timezone || '—'],
              ['Machines', (s) => units.filter((m) => m.installation?.location_id === s.id).length],
              ['Actions', (s) => <Button onClick={() => open(s)}>Edit location</Button>],
            ]}
          />
        </div>
      )}
      {tab === 'activity' && <Activity id={id} />}
      {site && <Site site={site} close={() => open(null)} app={app} c={c} />}
    </>
  )
}
