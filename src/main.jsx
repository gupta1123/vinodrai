import { hiddenField, installationRows, modelRows, settingsRows } from './ui/machineDisplay'
import { passphrase } from './ui/passphrase'
import { Knowledge } from './ui/Knowledge'
import { MachinePicker } from './ui/MachinePicker'
import { Customers as CustomerIndex, Customer as CustomerPage } from './ui/Accounts'
import {
  CustomerFields,
  UserFields,
  Grants,
  Setup,
  customerInput,
  memberInput,
} from './ui/AccountForms'
import { MachineEditor, InstallationPhoto, MachineFacts } from './ui/MachineEditor'
import { machinePayload, registerable, warranty } from './ui/machineRules'
import { PagedList, ReportPage } from './ui/Pagination'
import { MediaPreview, PdfInput, useStoredPreview } from './ui/MediaPreview'
import { Attachment, collectFiles } from './ui/Attachments'
import { ModelDirectory, ModelFields, modelPayload } from './ui/Models'
import DatePicker from './ui/CalendarField'
import { Contact, Support } from './ui/Resources'
import { Brand, Sidebar, Topbar, PhoneNav, sections, setupLinks } from './ui/Shell'
import { Tabs, SearchField } from './ui/Controls'
import React, { createContext, useContext, useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
  useSearchParams,
} from 'react-router-dom'
import {
  Users,
  Factory,
  Search,
  Eye,
  EyeOff,
  Plus,
  ChevronRight,
  Check,
  Copy,
  RefreshCw,
  ArrowRight,
  ArrowUpRight,
  Trash2,
  Pencil,
  ArrowDownUp,
  LockKeyhole,
  UserRound,
  Download,
  Building2,
  CheckCircle2,
  ChevronDown,
  FolderOpen,
} from 'lucide-react'
import '@fontsource-variable/geist'
import './style.css'
import './workspace.css'

import { api, clear, login, workspace, list, rows } from './api'
import './live.css'
import './mobile.css'
import { DetailNav, Sections, title as detailLabel } from './Details'
import { TriangleAlert, List, LayoutGrid, Filter } from 'lucide-react'
import { ActionMenu, Button, IconBtn, Drawer, Table } from './ui/Controls'
import { Fleet, Readings, EventLog, MachineList, State, Faults } from './ui/Monitoring'
import { connection, scopeLabel, summaryFaults, words, localTime, duration } from './ui/format'
import './ui/studio.css'
import { Select, PickerChange } from './ui/Pickers'
const Playground = import.meta.env.DEV ? React.lazy(() => import('./design/Playground')) : null
const labels = {
  catalogue: 'model',
  customers: 'customer',
  machines: 'machine',
  users: 'user',
  documents: 'document',
  planning: 'plan',
  maintenance: 'maintenance record',
  contact: 'support contact',
  connections: 'connection',
  mappings: 'tag mapping',
  password: 'password',
  photo: 'machine photo',
  resetLogin: 'password',
  permissions: 'permissions',
  credentials: 'machine key',
  sync: 'sync',
}
const Context = createContext(null)
const useApp = () => useContext(Context)
const get = (list, id) => list.find((o) => o.id === id)
function Login({ load }) {
  useEffect(() => {
    document.title = 'Sign in · Vinodrai'
  }, [])
  const [show, toggle] = useState(false),
    [error, fail] = useState(''),
    [busy, set] = useState(false)
  return (
    <main className="login">
      <header>
        <Brand />
      </header>
      <figure>
        <img src="/en-drawing.png" alt="Illustration of the EN-1000 machine" />
        <figcaption>
          <span>01</span> EN Series <i /> EN-1000
        </figcaption>
      </figure>
      <section>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            set(true)
            try {
              await login(Object.fromEntries(new FormData(e.currentTarget)))
              await load()
            } catch (err) {
              fail(err.message)
            } finally {
              set(false)
            }
          }}
        >
          <div className="login-heading">
            <h1>Sign in to Vinodrai</h1>
            <p>Use your workspace username or email.</p>
          </div>
          <label>
            Username or email
            <div className="secret">
              <UserRound />
              <input
                name="username"
                type="text"
                autoCapitalize="none"
                spellCheck={false}
                pattern=".*\S.*"
                autoComplete="username"
                placeholder="Enter username or email"
                required
              />
            </div>
          </label>
          <label>
            Password
            <div className="secret">
              <LockKeyhole />
              <input
                name="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                required
              />
              <IconBtn
                icon={show ? EyeOff : Eye}
                label={show ? 'Hide password' : 'Show password'}
                onClick={() => toggle(!show)}
              />
            </div>
          </label>
          {error && <p role="alert">{error}</p>}
          <Button type="submit" primary disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
            <ArrowRight />
          </Button>
        </form>
      </section>
      <small>© {new Date().getFullYear()} Vinodrai Engineers Pvt. Ltd.</small>
    </main>
  )
}
function App() {
  const [compact, collapse] = useState(localStorage.compactRail === 'yes')
  const [headSlot, slot] = useState(null),
    [db, set] = useState(),
    [failure, fail] = useState(''),
    [dark, theme] = useState(localStorage.studioTheme === 'dark')
  const [panel, open] = useState(null),
    [message, tell] = useState(''),
    [menu, expand] = useState(false)
  const navigate = useNavigate(),
    { pathname, state, search } = useLocation()
  const refreshed = useRef(0)
  const sequence = useRef(0)
  const load = () => {
    const token = ++sequence.current
    return workspace().then((data) => {
      if (token !== sequence.current) return data
      refreshed.current = Date.now()
      fail('')
      set(data)
      return data
    })
  }
  useEffect(() => {
    function out() {
      sequence.current++
      fail('')
      open(null)
      expand(false)
      set(null)
      navigate('/login', { replace: true })
    }
    window.addEventListener('signedout', out)
    load().catch((e) => {
      if (sessionStorage.getItem('vinodrai.phase1')) fail(e.message)
    })
    return () => window.removeEventListener('signedout', out)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.studioTheme = dark ? 'dark' : 'light'
  }, [dark])
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => tell(''), 2900)
      return () => clearTimeout(id)
    }
  }, [message])
  useEffect(() => {
    open(null)
    expand(false)
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 1001px)')
    const closeOnDesktop = () => {
      if (wide.matches) expand(false)
    }
    wide.addEventListener('change', closeOnDesktop)
    function keys(e) {
      if (e.key === 'Escape' && !document.querySelector('.sc-popup')) expand(false)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && db && !panel) {
        e.preventDefault()
        expand(false)
        open({ type: 'search' })
      }
    }
    window.addEventListener('keydown', keys)
    return () => {
      window.removeEventListener('keydown', keys)
      wide.removeEventListener('change', closeOnDesktop)
    }
  }, [db, panel])
  const signedIn = !!db
  useEffect(() => {
    if (
      !signedIn ||
      (![
        '/fleet',
        '/maintenance',
        '/machines',
        '/breakdowns',
        '/events',
        '/customers',
      ].includes(pathname) &&
        !(
          /^\/machines\/[^/]+$/.test(pathname) &&
          !pathname.endsWith('/new') &&
          ['overview', 'events', 'breakdowns'].includes(
            new URLSearchParams(search).get('tab') || 'overview',
          )
        )) ||
      panel ||
      menu
    )
      return
    const refresh = () => {
      if (!document.hidden && !document.querySelector('dialog[open],.sc-popup'))
        load().catch(() => tell('Refresh failed. Showing the previous readings.'))
    }
    const resume = () => {
      if (Date.now() - refreshed.current > 15000) refresh()
    }
    resume()
    document.addEventListener('visibilitychange', resume)
    const timer = setInterval(refresh, 60000)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [signedIn, pathname, search, panel, menu])
  if (failure)
    return (
      <div className="empty">
        <p>{failure}</p>
        <Button onClick={() => location.reload()}>Retry</Button>
        <Button onClick={clear}>Sign out</Button>
      </div>
    )
  if (db === undefined) return <div className="empty">Loading…</div>
  if (!db) return <Login load={load} />
  const edit = (type, item = {}, options = {}) => {
    if (
      !item.id &&
      (type === 'customers' || type === 'users' || (type === 'machines' && item.customer))
    ) {
      open({
        type,
        creating: true,
        item: { ...item, tenant_id: item.tenant_id || item.customer || db.user.tenant_id },
      })
      return
    }
    if (
      !item.id &&
      [
        'catalogue',
        'customers',
        'machines',
        'documents',
        'users',
        'planning',
        'maintenance',
        'connections',
        'mappings',
      ].includes(type)
    ) {
      navigate('/' + type + '/new?' + new URLSearchParams(item), {
        state: { origin: pathname + search },
      })
    } else open({ type, item, ...options })
  }
  const remove = (type, item) => open({ type, item, remove: true })
  const model = (id) => get(db.models, id),
    series = (id) => get(db.series, id)?.name,
    customer = (id) => get(db.customers, id),
    machine = (id) => get(db.machines, id)
  const matches = (r, m) => !r.target || [m.id, m.model].includes(r.target)
  const context = {
    ...db,
    headSlot,
    load,
    families: db.series,
    model,
    series,
    customer,
    machine,
    matches,
    edit,
    remove,
    tell,
    open,
    set,
  }
  const section = pathname.split('/')[1]

  const back =
    state?.origin ||
    (['users', 'planning', 'maintenance'].includes(section) ? '/machines' : '/' + section)

  return (
    <Context.Provider value={context}>
      <div className={'app ' + (menu ? 'expanded ' : '') + (compact ? 'compact' : '')}>
        <Sidebar {...{ section, menu, expand, compact, collapse, db, edit, theme, dark }} />
        <main inert={menu}>
          <Topbar {...{ db, section, back, pathname, expand, slot, edit, dark, theme }} />
          <div className="page" key={pathname}>
            {(db.telemetryMode === 'SIMULATED' ||
              db.machines.some((m) => m.telemetry_mode === 'SIMULATED')) &&
              !pathname.endsWith('/new') &&
              /^\/(machines|fleet|events|breakdowns|overview|$)/.test(pathname) && (
                <div className="simulation-note" role="note">
                  {db.machines.some((m) => m.telemetry_source === 'corvina')
                    ? 'Some machines still have simulated readings. Check each machine before using reports.'
                    : 'Machine readings and alerts are simulated.'}
                </div>
              )}
            <Routes>
              {import.meta.env.DEV && db.admin && (
                <Route
                  path="/design-system"
                  element={
                    <React.Suspense fallback="Loading components…">
                      <Head title="Component library" />
                      <Playground />
                    </React.Suspense>
                  }
                />
              )}
              <Route path="/machines" element={<Machines />} />
              <Route path="/machines/:id" element={<Machine />} />
              <Route path="/account" element={<Account />} />
              {db.admin && (
                <>
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/customers/:id" element={<Customer />} />
                  <Route path="/monitor" element={<LegacyMonitor />} />
                  <Route path="/maintenance" element={<MaintenanceDirectory />} />
                  <Route path="/settings" element={<SettingsDirectory />} />
                  <Route path="/documents" element={<Library />} />
                  <Route path="/catalogue" element={<Catalogue />} />
                  {['fleet', 'breakdowns', 'events', 'contact', 'connections', 'mappings'].map(
                    (k) => (
                      <Route key={k} path={'/' + k} element={<Area type={k} />} />
                    ),
                  )}
                </>
              )}
              {(db.admin
                ? [
                    'catalogue',
                    'customers',
                    'machines',
                    'users',
                    'documents',
                    'maintenance',
                    'planning',
                    'connections',
                    'mappings',
                  ]
                : db.manager
                  ? ['users']
                  : []
              ).map((k) => (
                <Route
                  key={k}
                  path={'/' + k + '/new'}
                  element={<Creation type={k} back={back} />}
                />
              ))}
              <Route
                path="*"
                element={<Navigate to={db.admin ? '/fleet' : '/machines'} replace />}
              />
            </Routes>
          </div>
          {!pathname.endsWith('/new') && (
            <PhoneNav section={section} admin={db.admin} openMenu={() => expand(true)} />
          )}
        </main>
        {panel &&
          (panel.type === 'search' ? <Finder /> : <Editor key={panel.type} panel={panel} />)}
        {message && (
          <div role="status" className="toast">
            <CheckCircle2 />
            {message}
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
function Head({ title, children }) {
  const { headSlot } = useApp()
  useEffect(() => {
    document.title = title + ' · Vinodrai'
  }, [title])
  return (
    headSlot &&
    createPortal(
      <div className="head">
        <h1>{title}</h1>
        <div className="buttons">{children}</div>
      </div>,
      headSlot,
    )
  )
}
const match = (q, ...values) => values.join(' ').toLowerCase().includes(q.trim().toLowerCase())
const pcs = (n) => n + ' machine' + (n === 1 ? '' : 's')
function Avatar({ item }) {
  return (
    <span className={'avatar hue' + (item.name.charCodeAt(0) % 5)}>
      {item.name
        .split(/\s+/)
        .map((x) => x[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()}
    </span>
  )
}
function Status({ active }) {
  return (
    <span className={'badge ' + (active ? 'green' : '')}>{active ? 'Active' : 'Inactive'}</span>
  )
}
function Empty({ text = 'No matches' }) {
  return (
    <div className="empty">
      <FolderOpen />
      {text}
    </div>
  )
}
function Customers() {
  return <CustomerIndex app={useApp()} Head={Head} />
}
function Art({ model }) {
  return (
    <div className={'art ' + (model?.image?.startsWith('/') ? 'product' : '')}>
      {model?.image ? <img src={model.image} alt="" /> : <Factory />}
    </div>
  )
}
function MachineImage({ machine: m, model: p }) {
  const { admin } = useApp()
  const path = admin && m.image_path ? 'admin/machines/' + m.id + '/preview' : null
  const file = useStoredPreview(path, m.image_path)
  const image =
    file?.preview_url || m.photo_url || m.image_url || p?.files?.photo?.preview_url || p?.image
  if (path && file === undefined)
    return (
      <div className="art">
        <span className="media-skeleton" />
      </div>
    )
  return <Art model={{ image }} />
}
function Directory({ units, owner = false }) {
  const { customer, admin, manager, permissions, edit } = useApp()
  return (
    <MachineList
      units={units}
      customer={customer}
      showOwner={admin && !owner}
      canAccess={(m) =>
        admin ||
        manager ||
        !Array.isArray(permissions) ||
        permissions.includes('BREAKDOWNS') ||
        permissions.some((p) => p.machine_id === m.id && p.allowed_modules?.includes('BREAKDOWNS'))
      }
      actions={
        admin || manager
          ? (m) => (
              <IconBtn label={'Edit ' + m.code} icon={Pencil} onClick={() => edit('machines', m)} />
            )
          : null
      }
    />
  )
}
function Grid({ units }) {
  const { model, series, customer, edit, admin, manager } = useApp()
  return units.length ? (
    <PagedList className="cards" label="Machines" items={units}>
      {(m) => {
        const p = model(m.model)
        return (
          <article className="card unit" key={m.id}>
            <MachineImage machine={m} model={p} />
            <section>
              <div className="between">
                <Link to={'/machines/' + m.id}>
                  <h2>{m.nickname || m.code}</h2>
                </Link>
                {(admin || manager) && (
                  <IconBtn
                    label={'Edit ' + m.code}
                    icon={Pencil}
                    onClick={() => edit('machines', m)}
                  />
                )}
              </div>
              <p>
                {m.nickname ? m.code + ' · ' : ''}
                {p.name}
              </p>
              <div className="read-status">
                <State value={connection(m)} />
                {words(m.run_status || m.run_state)}{' '}
                {m.active_breakdown_count > 0 && <Faults m={m} allowed={admin || manager} />}
              </div>
              <div className="owner">
                <Building2 />
                {customer(m.customer)?.name ||
                  m.nickname ||
                  m.run_state ||
                  m.status ||
                  'Machine details'}
                <ArrowUpRight />
              </div>
            </section>
          </article>
        )
      }}
    </PagedList>
  ) : (
    <Empty text="No machines" />
  )
}
function optionsFor(items) {
  return items.map((x) => (
    <option key={x.id} value={x.id}>
      {x.name}
    </option>
  ))
}
function SettingsDirectory() {
  return (
    <>
      <Head title="Settings" />
      <div className="card setup-links">
        {setupLinks.map(([key, name, Icon]) => (
          <Link key={key} to={'/' + key}>
            <Icon />
            {name}
            <ChevronRight />
          </Link>
        ))}
      </div>
    </>
  )
}
function MaintenanceDirectory() {
  const { machines, customer, load, tell } = useApp()
  const [q, set] = useState('')
  const active = machines.filter((m) => !m.status || m.status === 'ACTIVE')
  const known = active.every((m) => m.overdue_maintenance_count != null)
  const items = active
    .filter((m) => match(q, m.code, m.nickname, m.modelName, customer(m.customer)?.name))
    .sort((a, b) => (b.overdue_maintenance_count || 0) - (a.overdue_maintenance_count || 0))
  return (
    <>
      <Head title="Maintenance">
        <Button icon={RefreshCw} onClick={() => load().catch((e) => tell(e.message))}>
          Refresh
        </Button>
      </Head>
      <div className="tools">
        <SearchField value={q} set={set} placeholder="Search machines or customers" />
      </div>
      <div className="card maintenance-directory">
        <Table
          caption="Machine maintenance"
          items={items}
          columns={[
            [
              'Machine',
              (m) => (
                <Link to={'/machines/' + m.id + '?tab=maintenance'}>{m.nickname || m.code}</Link>
              ),
            ],
            ['Customer', (m) => customer(m.customer)?.name || 'Unassigned'],
            ...(active.some((m) => m.installation?.warranty_end)
              ? [
                  [
                    'Warranty',
                    (m) => warranty(m.installation, new Date().toLocaleDateString('sv-SE')) || '—',
                  ],
                ]
              : []),
            ...(known ? [['Overdue', (m) => m.overdue_maintenance_count]] : []),
            [
              'Service records',
              (m) => (
                <Link className="text-link" to={'/machines/' + m.id + '?tab=maintenance'}>
                  View maintenance <ChevronRight />
                </Link>
              ),
            ],
          ]}
        />
      </div>
    </>
  )
}
function LegacyMonitor() {
  const { search, hash } = useLocation()
  const filters = new URLSearchParams(search)
  if (!filters.has('access')) filters.set('access', 'ACTIVE')
  return <Navigate replace to={{ pathname: '/machines', search: filters.toString(), hash }} />
}

function Machines() {
  const [expanded, expandFilters] = useState(false)
  const { machines, customers, model, series, families, edit, admin, manager, load, tell } =
    useApp()
  const [params, change] = useSearchParams(),
    q = params.get('q') || '',
    tab = params.get('access') || 'all',
    family = params.get('series') || '',
    owner = params.get('customer') || '',
    search = (v) => choose('q', v),
    pick = (v) => choose('series', v),
    status = params.get('state') || '',
    grid = params.get('view') === 'grid'
  function choose(k, v) {
    const p = new URLSearchParams(params)
    if (v) p.set(k, v)
    else p.delete(k)
    change(p, { replace: true })
  }
  const units = machines.filter(
    (m) =>
      (!owner || m.customer === owner) &&
      (!status ||
        status === connection(m) ||
        (status === 'Faults' && m.active_breakdown_count > 0) ||
        (status === 'Failed' && m.sync_status === 'FAILED') ||
        status === words(m.run_status || m.run_state)) &&
      (!family || model(m.model).series === family) &&
      match(
        q,
        m.code,
        m.nickname,
        m.modelName,
        m.installation?.location,
        model(m.model).name,
        series(model(m.model).series),
        get(customers, m.customer)?.name,
      ) &&
      (tab === 'all' ||
        (tab === 'review'
          ? !m.model_id || !registerable(model(m.model))
          : tab === 'warranty'
            ? ['Expired', 'Expires soon'].includes(
                warranty(m.installation, new Date().toLocaleDateString('sv-SE')),
              )
            : (m.status || 'ACTIVE') === tab)),
  )
  return (
    <>
      <Head title="Machines">
        <IconBtn
          icon={RefreshCw}
          label="Refresh machines"
          onClick={() => load().catch((e) => tell(e.message))}
        />
        {admin && (
          <Button primary icon={Plus} onClick={() => edit('machines')}>
            Add machine
          </Button>
        )}
        {manager && (
          <Button onClick={() => edit('users')} icon={Plus} primary>
            Add user
          </Button>
        )}
      </Head>
      <div className="machine-shortcuts">
        <Tabs
          items={[
            ['all', 'All'],
            ['Online', 'Online'],
            ['Offline', 'Offline'],
            ['Running', 'Running'],
            ['Faults', 'Breakdowns'],
            ...(admin ? [['DEACTIVATED', 'Inactive']] : []),
          ]}
          value={tab === 'DEACTIVATED' ? tab : status || tab}
          set={(key) => {
            const next = new URLSearchParams(params)
            next.delete('state')
            next.delete('access')
            if (key === 'DEACTIVATED') next.set('access', key)
            else if (key !== 'all') next.set('state', key)
            change(next, { replace: true })
          }}
        />
        <button className="machine-filter-toggle" type="button" aria-expanded={expanded}
          aria-controls="machine-filters" onClick={() => expandFilters(!expanded)}>
          <Filter size={15} /> {expanded ? 'Hide filters' : 'Filters'}
        </button>
        {admin && (
          <Link className="text-link" to="/events">View events <ArrowUpRight size={15} /></Link>
        )}
      </div>
      <div id="machine-filters" className="tools machine-filters" data-expanded={expanded}>
        {admin && (
          <Select aria-label="Registration status" value={tab} onChange={e => choose('access', e.target.value)}>
            <option value="all">All registrations</option>
            <option value="ACTIVE">Active</option>
            <option value="DEACTIVATED">Inactive</option>
            <option value="review">Needs review</option>
            <option value="warranty">Warranty due</option>
          </Select>
        )}
        {admin && (
          <Select
            value={owner}
            aria-label="Customer"
            onChange={(e) => choose('customer', e.target.value)}
          >
            <option value="">All customers</option>
            {optionsFor(customers)}
          </Select>
        )}
        <Select
          aria-label="Machine condition"
          value={status}
          onChange={(e) => choose('state', e.target.value)}
        >
          <option value="">All conditions</option>
          {[
            'Online',
            'Offline',
            'Stale',
            'Faults',
            'Failed',
            'Running',
            ...new Set(
              machines
                .map((m) => words(m.run_status || m.run_state))
                .filter((s) => !['Unknown', 'Running', 'Online', 'Offline', 'Stale', 'Faults', 'Failed'].includes(s)),
            ),
          ].map((o) => (
            <option value={o} key={o}>
              {{
                Stale: 'Outdated data',
                Failed: 'Sync failed',
                Faults: 'Active breakdowns',
              }[o] || o}
            </option>
          ))}
        </Select>
        <Select aria-label="Series" value={family} onChange={(e) => pick(e.target.value)}>
          <option value="">All series</option>
          {optionsFor(families)}
        </Select>
        <SearchField value={q} set={search} placeholder="Search machines" />
        {(owner || family || status || q || tab !== 'all') && (
          <Button onClick={() => change(grid ? { view: 'grid' } : {}, { replace: true })}>
            Clear filters
          </Button>
        )}
        <IconBtn
          icon={grid ? List : LayoutGrid}
          label={grid ? 'List view' : 'Card view'}
          onClick={() => choose('view', grid ? '' : 'grid')}
        />
      </div>
      {grid ? (
        <Grid units={units} />
      ) : (
        <div className="card">
          <Directory units={units} />
        </div>
      )}
      {manager && <UsersList />}
    </>
  )
}
function Finder() {
  const { customers, machines, model, open, admin } = useApp()
  const [q, set] = useState('')
  useEffect(() => {
    document.querySelector('dialog input')?.focus()
  }, [])
  const close = () => open(null)
  const items = [
    ...customers.map((c) => [
      c.name,
      'Customer · ' + (c.email || c.person || c.name),
      '/customers/' + c.id,
    ]),
    ...machines.map((m) => [
      m.nickname || m.code,
      [m.code, model(m.model).name].join(' · '),
      '/machines/' + m.id,
    ]),
  ]
  const results = items.filter((row) => match(q, ...row.slice(0, 2)))
  return (
    <Drawer title="Search workspace" kind="command" close={close}>
      <section
        className="fields finder-results"
        onKeyDown={(e) => {
          const links = [...e.currentTarget.querySelectorAll('a')]
          if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
            e.preventDefault()
            links[0]?.click()
          }
          if (links.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
            e.preventDefault()
            const index = links.indexOf(e.target)
            links[
              index < 0
                ? e.key === 'ArrowDown'
                  ? 0
                  : links.length - 1
                : (index + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length
            ].focus()
          }
        }}
      >
        <SearchField
          value={q}
          set={set}
          placeholder={admin ? 'Customers and machines' : 'Search machines'}
        />
        {['customers', 'machines'].map((group) => {
          const entries = results.filter(([, , to]) => to.startsWith('/' + group + '/'))
          return entries.length ? (
            <React.Fragment key={group}>
              <h3>{pretty(group)}</h3>
              {entries.map(([title, desc, to]) => (
                <Link key={to} className="between" to={to} onClick={close}>
                  <b>{title}</b>
                  <small>{desc}</small>
                </Link>
              ))}
            </React.Fragment>
          ) : null
        })}
        {!results.length && <Empty text="No matching customers or machines" />}
      </section>
    </Drawer>
  )
}
function PasswordChoice({ existing }) {
  const [choices, set] = useState([]),
    [value, pick] = useState(''),
    [copy, copied] = useState(false),
    [show, toggle] = useState(false),
    [error, fail] = useState('')
  async function generate() {
    try {
      set(Array.from({ length: 3 }, passphrase))
      fail('')
    } catch {
      fail('Could not generate passwords.')
    }
  }
  return (
    <div className="password">
      <div className="between">
        <label htmlFor="pin">{existing ? 'New password' : 'Password'}</label>
        <button type="button" className="accent" onClick={generate}>
          <RefreshCw />
          Generate
        </button>
      </div>
      <div className="secret">
        <input
          id="pin"
          autoComplete="new-password"
          required={!existing}
          name="password"
          type={show ? 'text' : 'password'}
          minLength={8}
          placeholder={existing ? 'Leave blank to keep current' : 'At least 8 characters'}
          value={value}
          onChange={(e) => {
            pick(e.target.value)
            copied(false)
          }}
        />
        <IconBtn icon={show ? EyeOff : Eye} label="Toggle password" onClick={() => toggle(!show)} />
        <IconBtn
          label={copy ? 'Copied' : 'Copy password'}
          disabled={value.length < 8}
          icon={copy ? Check : Copy}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value)
              copied(true)
            } catch {
              toggle(true)
              fail('Select and copy the password.')
            }
          }}
        />
      </div>
      <small>
        Use at least 8 characters. {existing ? 'Leave blank to keep the current password.' : ''}
      </small>
      {choices.length > 0 && (
        <div className="choices">
          {choices.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={value === n}
              onClick={() => {
                pick(n)
                toggle(true)
                copied(false)
              }}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
function upload(file) {
  if (file.size > 10 * 1024 * 1024) throw Error('Choose a file smaller than 10 MB.')
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(Error('File could not be opened.'))
    reader.readAsDataURL(file)
  })
}
const pretty = (s) =>
  String(s)
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
function show(v) {
  if (v == null || v === '') return '—'
  if (typeof v === 'boolean') return v ? 'Yes' : 'No'
  if (typeof v === 'object') return <Data data={v} />
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v))
    return new Date(v).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  return String(v)
}
function Data({ data }) {
  if (!data || typeof data !== 'object') return <span>{show(data)}</span>
  if (Array.isArray(data))
    return data.length ? (
      <div className="records">
        {data.map((r, i) => (
          <div className="entry" key={i}>
            {show(r)}
          </div>
        ))}
      </div>
    ) : (
      <Empty text="No records" />
    )
  const fields = Object.entries(data).filter(
    ([k, value]) =>
      !hiddenField(k, value) &&
      ![
        'report',
        'previous_service_id',
        'object_path',
        'download_url',
        'pagination',
        'id',
        'machine_id',
        'tenant_id',
      ].includes(k),
  )
  return (
    <div className="values">
      {fields.map(([k, v]) => (
        <div key={k} className={typeof v === 'object' && v ? 'wide' : ''}>
          <small>{detailLabel(k)}</small>
          {k.endsWith('_sec') ? duration(v) : show(v)}
        </div>
      ))}
    </div>
  )
}
function Remote({ path, children, all = false }) {
  const { revision } = useApp()
  const [result, set] = useState(null),
    [retry, again] = useState(0)
  useEffect(() => {
    let active = true
    set((prev) => (prev?.path === path ? prev : null))
    ;(all ? list(path) : api(path))
      .then((value) => {
        if (active) set({ value, path })
      })
      .catch((e) => {
        if (active) set({ error: e.message })
      })
    return () => {
      active = false
    }
  }, [path, retry, revision, all])
  if (!result || (!result.error && result.path !== path))
    return (
      <div className="loading" role="status">
        Loading…
      </div>
    )
  if (result.error)
    return (
      <div role="alert">
        {result.error} <button onClick={() => again(retry + 1)}>Retry</button>
      </div>
    )
  return children ? children(result.value) : <Data data={result.value} />
}
function Report({ path, compact = false, ...options }) {
  const query = path + (path.includes('?') ? '&' : '?') + (compact ? '' : 'page_size=50&') + 'page='
  return (
    <Remote path={query + '1'}>
      {(data) => (
        <ReportRows key={query} initial={data} query={query} compact={compact} {...options} />
      )}
    </Remote>
  )
}

function ReportRows({ initial, query, compact, detail, moduleName, events, global, breakdowns }) {
  const { machine, customer, admin, tell } = useApp()
  const field = Array.isArray(initial.history) ? 'history' : 'data'
  const [batch, setBatch] = useState(null)
  const first = initial[field] || []
  // A background refresh of the same leading records must not discard later pages.
  const unchanged =
    batch &&
    batch.initial.pagination?.total === initial.pagination?.total &&
    first.length === batch.initial[field]?.length &&
    first.every((r, i) => r.id && r.id === batch.initial[field][i]?.id)
  const active = batch?.initial === initial || unchanged ? batch : null
  const items =
    active && active.initial !== initial
      ? first.concat(active.items.slice(first.length))
      : (active?.items ?? first)
  const page = active?.page ?? 1
  const metadata = active?.pagination ?? initial.pagination
  const total = compact ? items.length : (metadata?.total ?? metadata?.total_count ?? items.length)
  async function load() {
    setBatch({ initial, items, page, busy: true, pagination: metadata })
    try {
      const result = await api(query + (page + 1))
      const more = result[field]
      if (!more?.length || (more[0].id && more[0].id === first[0]?.id))
        throw Error('Unable to retrieve the next records.')
      setBatch({
        initial,
        items: items.concat(more),
        page: page + 1,
        pagination: result.pagination,
      })
    } catch (e) {
      setBatch({ initial, items, page, error: e.message, pagination: metadata })
    }
  }
  const result = active ? { ...initial, [field]: items } : initial
  return (
    <ReportPage.Provider
      value={{
        items,
        total,
        more: total > items.length,
        load,
        busy: active?.busy,
        error: active?.error,
      }}
    >
      {events ? (
        <EventLog
          lookup={machine}
          customer={customer}
          result={result}
          render={show}
          global={global}
          breakdowns={breakdowns}
          download={admin ? (id) => download(id).catch((e) => tell(e.message)) : null}
        />
      ) : detail ? (
        <Sections value={result} moduleName={moduleName} render={show} heading="Summary" />
      ) : (
        <Data data={result} />
      )}
    </ReportPage.Provider>
  )
}
function Actions({ type, item, canDelete = false }) {
  const { edit, remove } = useApp()
  const name = item.name || item.title || item.planned_recipe_name || labels[type]
  return (
    <ActionMenu
      label={'Actions for ' + name}
      items={[
        ['Edit ' + labels[type], Pencil, () => edit(type, item)],
        ...(canDelete ? [['Delete ' + labels[type], Trash2, () => remove(type, item), true]] : []),
      ]}
    />
  )
}
function UsersList({ buyer }) {
  const { admin, edit } = useApp()
  return (
    <section className="card collection spaced">
      <div className="between">
        <h2>{buyer ? 'Access management' : 'Users'}</h2>
        {buyer && (
          <Button primary icon={Plus} onClick={() => edit('users', { tenant_id: buyer })}>
            Add user
          </Button>
        )}
      </div>
      <Remote path={'client/users' + (buyer ? '?tenant_id=' + buyer : '')}>
        {(d) =>
          rows(d).length ? (
            <PagedList items={rows(d)} label="Users">
              {(u) => (
                <div className="item access-row" key={u.id}>
                  <div className="grow">
                    <b>{u.name}</b>
                    <small>
                      {u.username || u.email} · {scopeLabel(u.role)}
                    </small>
                  </div>
                  {u.role === 'CLIENT_ADMIN' && <small>All customer machines</small>}
                  {u.role === 'CLIENT_USER' && (
                    <Button
                      onClick={() =>
                        edit('permissions', {
                          ...u,
                          tenant_id: buyer || u.tenant_id,
                        })
                      }
                    >
                      Manage access
                    </Button>
                  )}
                  {(u.role === 'CLIENT_USER' || (admin && u.role === 'CLIENT_ADMIN')) && (
                    <Actions type="users" item={u} canDelete />
                  )}
                </div>
              )}
            </PagedList>
          ) : (
            <Empty text="No users" />
          )
        }
      </Remote>
    </section>
  )
}
function Customer() {
  return <CustomerPage app={useApp()} {...{ Head, Directory, UsersList }} />
}
function Library(props) {
  return <Knowledge {...props} app={useApp()} Head={Head} Remote={Remote} />
}
function Catalogue() {
  const { models, machines, edit, catalogueSeries, load } = useApp()
  return (
    <ModelDirectory
      Resources={Library}
      {...{ models, machines, edit, Head, Data, catalogueSeries, load }}
    />
  )
}
const routes = {
  catalogue: 'admin/machine-models',
  fleet: 'admin/fleet/overview',
  events: 'admin/events',
  documents: 'admin/documents',
  contact: 'admin/support-contact',
  connections: 'admin/corvina/connections',
  mappings: 'admin/tag-mappings',
  customers: 'admin/buyers',
  users: 'client/users',
  machines: 'admin/machines',
  password: 'auth/change-password',
}
function Events({ m, breakdowns = false, compact = false }) {
  const { machines, customers } = useApp()
  const [params, change] = useSearchParams()
  const [filtersOpen, showFilters] = useState(false)
  const [values, set] = useState(() => ({
    active_only: breakdowns && (!m || params.get('active') === 'true') ? 'true' : '',
    tenant_id: !m ? params.get('tenant_id') || '' : '',
  }))
  const options = {
    ...values,
    ...(m ? { machine_id: m.id } : {}),
    ...(breakdowns ? { event_type: 'BREAKDOWN' } : {}),
  }
  const rangeError = values.from && values.to && values.from > values.to
  const q = new URLSearchParams(
    Object.entries(options)
      .filter(([, v]) => v)
      .map(([k, v]) => [k, ['from', 'to'].includes(k) ? new Date(v).toISOString() : v]),
  )
  if (compact) q.set('page_size', '5')
  const path = (breakdowns && m ? 'machines/' + m.id + '/breakdowns' : 'admin/events') + '?' + q
  function update(key, v) {
    set({
      ...values,
      [key]: v,
      ...(key === 'tenant_id' ? { machine_id: '' } : {}),
    })
  }
  const select = (k, name, choices) => (
    <Select aria-label={name} value={values[k] || ''} onChange={(e) => update(k, e.target.value)}>
      <option value="">{name}</option>
      {choices.map(([id, label]) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </Select>
  )
  return (
    <div className="stack">
      {!compact && (
        <div className="filter-group">
          <Button
            className="filter-toggle"
            icon={Filter}
            aria-expanded={filtersOpen}
            aria-controls="log-filters"
            onClick={() => showFilters(!filtersOpen)}
          >
            {filtersOpen ? 'Hide filters' : 'Filters'}
            {Object.values(values).some(Boolean)
              ? ' · ' + Object.values(values).filter(Boolean).length
              : ''}
          </Button>
          <div id="log-filters" className={'tools event-filters' + (filtersOpen ? ' open' : '')}>
            {select('active_only', 'All statuses', [['true', 'Active only']])}
            {!m &&
              select(
                'tenant_id',
                'All customers',
                customers.map((c) => [c.id, c.name]),
              )}
            {!m &&
              select(
                'machine_id',
                'All machines',
                machines
                  .filter((x) => !values.tenant_id || x.customer === values.tenant_id)
                  .map((x) => [x.id, x.nickname ? x.nickname + ' · ' + x.code : x.code]),
              )}
            {!breakdowns &&
              select(
                'event_type',
                'All events',
                ['START', 'STOP', 'ALARM', 'BREAKDOWN'].map((v) => [v, words(v)]),
              )}
            {select(
              'severity',
              'All severities',
              ['CRITICAL', 'WARNING', 'INFO'].map((v) => [v, words(v)]),
            )}
            <div className="sc-range">
              {['from', 'to'].map((k) => (
                <label key={k}>
                  {pretty(k)}
                  <DatePicker
                    type="datetime-local"
                    value={values[k] || ''}
                    onChange={(e) => update(k, e.target.value)}
                  />
                </label>
              ))}
            </div>
            <Button
              onClick={() => {
                set({})
                if (params.has('tenant_id') || params.has('active')) {
                  const p = new URLSearchParams(params)
                  p.delete('tenant_id')
                  p.delete('active')
                  change(p, { replace: true })
                }
              }}
            >
              Clear filters
            </Button>
          </div>
        </div>
      )}
      {rangeError ? (
        <p role="alert">Choose an end time after the start time.</p>
      ) : (
        <Report
          key={path}
          events
          compact={compact}
          global={!m}
          breakdowns={breakdowns}
          path={path}
        />
      )}
    </div>
  )
}
function Area({ type }) {
  const { edit, machines, models, load, tell } = useApp()
  const [filter, set] = useState('')
  const path = routes[type],
    title = sections.find(([k]) => k === type)[1]
  const collection = ['connections', 'mappings'].includes(type)
  if (['fleet', 'events', 'breakdowns'].includes(type))
    return (
      <>
        <Head title={title}>
          <Button icon={RefreshCw} onClick={() => load().catch((e) => tell(e.message))}>
            Refresh
          </Button>
        </Head>
        {type === 'fleet' ? (
          <div className="stack">
            <Remote path={path}>
              {(d) => (
                <Fleet data={d} units={machines}>
                  {(affected) => <Directory units={affected} />}
                </Fleet>
              )}
            </Remote>
            <div className="section-title">
              <h2>Recent events</h2>
              <Link to="/events">
                View events <ChevronRight />
              </Link>
            </div>
            <Events compact />
          </div>
        ) : (
          <Events key={type} breakdowns={type === 'breakdowns'} />
        )}
      </>
    )
  return (
    <>
      <Head title={title}>
        {collection && (
          <Button
            primary
            icon={Plus}
            onClick={() =>
              edit(
                type,
                filter
                  ? {
                      [type === 'mappings' ? 'model_id' : 'machine_id']: filter,
                    }
                  : {},
              )
            }
          >
            Add {labels[type]}
          </Button>
        )}
      </Head>
      {type === 'mappings' && (
        <div className="tools">
          <Select aria-label="Filter" value={filter} onChange={(e) => set(e.target.value)}>
            <option value="">All {type === 'mappings' ? 'models' : 'machines'}</option>
            {(type === 'mappings' ? models : machines).map((m) => (
              <option key={m.id} value={m.id}>
                {m.code || m.name}
              </option>
            ))}
          </Select>
        </div>
      )}
      <section className="card live">
        {type === 'contact' && (
          <Remote path={path}>
            {(r) => {
              const c = r.contact || r.data || r
              return (
                <>
                  <div className="between">
                    <h2>Support contact</h2>
                    <Button icon={Pencil} onClick={() => edit(type, c)}>
                      Edit details
                    </Button>
                  </div>
                  <Contact info={c} />
                </>
              )
            }}
          </Remote>
        )}
        {collection && (
          <Records
            type={type}
            path={
              path + (filter ? (type === 'mappings' ? '?model_id=' : '?machine_id=') + filter : '')
            }
          />
        )}
      </section>
    </>
  )
}
async function download(id) {
  const { url } = await api('admin/documents/' + id + '/download')
  if (!url?.startsWith('https://')) throw Error('No downloadable PDF.')
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.click()
}
function Records({ path, type, machineId }) {
  const { machine, recordRevision } = useApp()
  const [term, search] = useState('')
  return (
    <Remote key={recordRevision} path={path} all={!['connections', 'mappings'].includes(type)}>
      {(r) => {
        const items = rows(r).filter((v) =>
          match(
            term,
            v.title,
            v.name,
            v.planned_recipe_name,
            v.canonical_field,
            v.profile_name,
            v.raw_tag_key,
            v.record_type,
            v.doc_type,
            v.model,
            v.is_general ? 'general' : '',
            v.doc_type ? (v.published === false ? 'draft' : 'published') : '',
            v.fault_code,
            v.org_id,
            machine(v.machine_id)?.code,
          ),
        )
        return (
          <>
            <SearchField value={term} set={search} placeholder={'Search ' + type} />
            {items.length ? (
              <PagedList items={items} label={type} resetKey={path + term}>
                {(v, i) => {
                  const item = {
                    ...v,
                    machine_id: v.machine_id || machineId,
                    id: v.record_id || v.id || v.plan_id || v.maintenance_id,
                  }
                  return (
                    <div className="item resource-row" key={item.id || i}>
                      <details className="grow">
                        <summary>
                          <b>
                            {v.title ||
                              v.planned_recipe_name ||
                              v.name ||
                              v.raw_tag_key ||
                              pretty(type)}{' '}
                            <ChevronDown />
                          </b>
                          <small>
                            {[
                              machine(v.machine_id)?.code,
                              v.plan_date,
                              v.record_type &&
                                (v.record_type === 'COMPLETED_EVENT'
                                  ? !v.completed_at || Date.parse(v.completed_at) > Date.now()
                                    ? 'Check completion date'
                                    : null
                                  : v.record_type === 'DUE' &&
                                      (Date.parse(v.due_at) < Date.now() ||
                                        (v.due_running_hours != null &&
                                          machine(v.machine_id)?.installation?.running_hours >=
                                            v.due_running_hours))
                                    ? 'Overdue'
                                    : pretty(v.record_type)),
                              v.variance != null &&
                                'Variance ' + (v.variance > 0 ? '+' : '') + v.variance,
                              v.due_running_hours != null &&
                                'Due at ' + v.due_running_hours + ' hr',
                              v.planned_quantity != null && 'Planned ' + v.planned_quantity,
                              v.actual_quantity != null && 'Actual ' + v.actual_quantity,
                              v.due_date,
                              v.technician,
                              v.repeat_days && 'Every ' + v.repeat_days + ' days',
                              v.due_at && 'Due ' + localTime(v.due_at),
                              v.due_datetime && localTime(v.due_datetime),
                              v.completed_at && 'Completed ' + localTime(v.completed_at),
                              v.archived && 'Archived after transfer',
                              v.fault_code,
                              typeof v.is_active === 'boolean' &&
                                (v.is_active ? 'Active' : 'Inactive'),
                              v.profile_name,
                              v.canonical_field,
                              v.org_id,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </small>
                        </summary>
                        {v.report && (
                          <MediaPreview
                            variant="card"
                            title="Service report"
                            stored={v.report}
                            src={v.report.url}
                            name={v.report.name}
                          />
                        )}
                        <Data data={v} />
                      </details>
                      {item.id &&
                        !v.archived &&
                        (type === 'mappings' ? (
                          <DeleteMapping item={item} />
                        ) : (
                          <Actions type={type} item={item} canDelete={type !== 'connections'} />
                        ))}
                    </div>
                  )
                }}
              </PagedList>
            ) : (
              <Empty text={'No ' + type + ' records in this view.'} />
            )}
          </>
        )
      }}
    </Remote>
  )
}
function DeleteMapping({ item }) {
  const { remove } = useApp()
  return <IconBtn icon={Trash2} label="Delete mapping" onClick={() => remove('mappings', item)} />
}
function Account() {
  const { user, edit } = useApp()
  return (
    <>
      <Head title="Account">
        <Button icon={LockKeyhole} onClick={() => edit('password')}>
          Change password
        </Button>
      </Head>
      <div className="card live">
        <Data
          data={{
            name: user.name,
            username: user.username,
            email: user.email,
            role: scopeLabel(user.role),
            phone: user.phone,
          }}
        />
      </div>
    </>
  )
}
function MachineSummary({ m, tabs, current }) {
  const { customer, model, admin } = useApp(),
    owner = customer(m.customer),
    p = model(m.model)
  return (
    <section className="card identity-card">
      <div className="identity-details">
        <div className="lead">
          <MachineImage machine={m} model={p} />
          <div>
            <small>{p.series === 'Other' ? 'Model' : p.series}</small>
            <b>{p.name}</b>
            <small>{m.code}</small>
          </div>
        </div>
        {admin && (
          <div>
            <small>Customer</small>
            {owner ? (
              <Link to={'/customers/' + owner.id}>
                {owner.name}
                <ArrowUpRight />
              </Link>
            ) : (
              m.tenant_name || '—'
            )}
          </div>
        )}
        <div>
          <small>Connection</small>
          <State value={connection(m)} />
        </div>
        <div>
          <small>Operation</small>
          {words(m.run_status || m.run_state)}
        </div>
        {tabs.includes('breakdowns') && (
          <div>
            <small>Breakdowns</small>
            <Faults m={m} />
          </div>
        )}
        {admin && typeof m.sync_enabled === 'boolean' && (
          <div>
            <small>Auto sync</small>
            {m.sync_enabled && m.telemetry_mode === 'SIMULATED'
              ? 'Simulated'
              : m.sync_enabled && m.telemetry_mode === 'LIVE'
                ? 'CORVINA'
                : 'Disabled'}
          </div>
        )}
      </div>
      <DetailNav tabs={tabs} current={current} />
    </section>
  )
}
function Machine() {
  const { admin, manager, machine, edit, permissions, load, tell } = useApp(),
    { id } = useParams(),
    m = machine(id)
  const [params] = useSearchParams(),
    tab = params.get('tab') || 'overview'
  if (!m) return <Empty text="Machine not found" />
  const allowed = Array.isArray(permissions)
    ? permissions.every((p) => typeof p === 'string')
      ? permissions
      : permissions.find((p) => p.machine_id === id)?.allowed_modules || []
    : null
  const tabs =
    m.status === 'DEACTIVATED' && admin
      ? ['overview', 'audit-logs', 'documents', 'settings']
      : [
          'overview',
          ...(admin ? ['documents'] : []),
          'breakdowns',
          'production',
          'recipes',
          'planning',
          'maintenance',
          'energy',
          ...(!admin ? ['support'] : []),
          'exports',
          ...(admin ? ['events', 'audit-logs', 'settings'] : []),
        ].filter(
          (k) =>
            !allowed ||
            admin ||
            manager ||
            k === 'overview' ||
            allowed.includes(
              { support: 'MANUALS', exports: 'REPORTS_EXPORT' }[k] || k.toUpperCase(),
            ),
        )
  return (
    <>
      <Head title={m.nickname || m.code}>
        <IconBtn
          label="Refresh readings"
          icon={RefreshCw}
          onClick={() => load().catch((e) => tell(e.message))}
        />
        {(admin || manager) && (
          <Button icon={Pencil} onClick={() => edit('machines', m)}>
            Edit machine
          </Button>
        )}
        {admin &&
          m.sync_enabled &&
          m.status === 'ACTIVE' &&
          ['SIMULATED', 'LIVE'].includes(m.telemetry_mode) && (
            <Button icon={RefreshCw} onClick={() => edit('sync', m)}>
              {m.telemetry_mode === 'LIVE' ? 'Sync now' : 'Run simulation'}
            </Button>
          )}
      </Head>
      <MachineSummary m={m} tabs={tabs} current={tabs.includes(tab) ? tab : 'overview'} />
      {admin && m.needsModel && (
        <p className="simulation-note">
          Model “{m.modelName}” is unlinked. Edit the machine to confirm its catalogue model.
        </p>
      )}
      <section className="machine-content">
        {tabs.includes(tab) || m.status === 'DEACTIVATED' ? (
          <MachineTab
            canInvestigate={tabs.includes('breakdowns')}
            key={tab + params.toString()}
            tab={tabs.includes(tab) ? tab : 'overview'}
            m={m}
          />
        ) : (
          <Empty text="Module unavailable" />
        )}
      </section>
    </>
  )
}
function ConnectionCheck({ m }) {
  const { load, tell } = useApp()
  const [result, set] = useState(null)
  const [busy, wait] = useState(false)
  async function run(activate = false) {
    if (
      activate &&
      !window.confirm(
        'Enable real readings for ' + m.code + '? Simulated history will be excluded from reports.',
      )
    )
      return
    wait(true)
    try {
      const r = await api(
        'admin/machines/' + m.id + '/corvina/' + (activate ? 'commission' : 'check'),
        activate ? { confirm: true, expected_updated_at: m.updated_at } : {},
        'POST',
      )
      if (activate) {
        set(null)
        await load()
        tell('CORVINA monitoring enabled.')
      } else set(r)
    } catch (e) {
      set({ issues: [e.message] })
    } finally {
      wait(false)
    }
  }
  return (
    <section className="card live">
      <div className="between">
        <h3>CORVINA</h3>
        <Button disabled={busy || m.status !== 'ACTIVE'} onClick={() => run()}>
          {busy ? 'Checking...' : 'Check connection'}
        </Button>
      </div>
      <p>
        {m.corvina_device_id || 'No device linked'}
        {m.corvina_profile_name ? ' / ' + m.corvina_profile_name : ''}
      </p>
      {result && (
        <div role="status">
          {result.issues?.map((v) => (
            <p key={v}>{v}</p>
          ))}
          {result.ready && (
            <>
              <p>Device and alarms verified. {result.fields} mapped fields.</p>
              {m.telemetry_mode !== 'LIVE' && (
                <Button disabled={busy} primary onClick={() => run(true)}>
                  Enable live sync
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </section>
  )
}
function MachineTab({ tab, m, canInvestigate }) {
  const { admin, edit, tell, model } = useApp(),
    id = m.id,
    path = 'machines/' + id
  const [options, set] = useState({}),
    [busy, wait] = useState(false)
  if (admin && tab === 'documents') return <Library machine={m} />
  if (tab === 'breakdowns' || tab === 'events')
    return <Events m={m} breakdowns={tab === 'breakdowns'} />
  const fields =
    {
      planning: ['from_date', 'to_date'],
      production: ['from', 'to'],
      recipes: ['from', 'to'],
      energy: ['granularity', 'meter_type', 'from', 'to'],
      maintenance: ['record_type'],

      exports: ['type', 'format'],
    }[tab] || []
  const choices = {
    granularity: ['cycle', 'hour'],
    meter_type: ['ELECTRICITY', 'DIESEL', 'GAS_LPG', 'NATURAL_GAS'],
    record_type: ['DUE', 'REMINDER', 'COMPLETED_EVENT'],

    type: ['machine', 'production', 'breakdowns', 'energy'],
    format: ['csv', 'xlsx'],
  }
  const q = new URLSearchParams(
    Object.entries(options)
      .filter(([, v]) => v)
      .map(([k, v]) => [k, ['from', 'to'].includes(k) ? new Date(v).toISOString() : v]),
  )
  const read = path + '/' + tab + (q.size ? '?' + q : '')
  if (tab === 'overview') {
    const catalogue = model(m.model)
    const specs = (info) => (
      <MachineFacts title="Model specifications" rows={modelRows({ ...catalogue, ...info })} />
    )
    return (
      <>
        {admin && (
          <MachineFacts title="Machine details"
            rows={installationRows(m, new Date().toLocaleDateString('sv-SE'))} />
        )}
        {m.status === 'DEACTIVATED' ? specs() : (
          <Remote path={path}>
            {(data) => (
              <>
                <Readings data={data} m={m} canInvestigate={canInvestigate} />
                {specs(data.model_info || data.machine?.model_info)}
              </>
            )}
          </Remote>
        )}
      </>
    )
  }
  if (tab === 'settings')
    return (
      <>
        <div className="tools">
          <Button onClick={() => edit('photo', m)}>
            {m.image_path || m.image_url ? 'Manage photo' : 'Upload photo'}
          </Button>
          <Button onClick={() => edit('credentials', m)}>Issue machine key</Button>
        </div>
        <ConnectionCheck key={m.id + m.updated_at} m={m} />
        <Remote path={'admin/' + path}>
          {(d) => <MachineFacts title="Monitoring settings" rows={settingsRows(d)} />}
        </Remote>
      </>
    )
  if (tab === 'audit-logs')
    return <Report detail moduleName="audit" path={'admin/' + path + '/audit-logs'} />
  if (tab === 'support')
    return <Remote path={read}>{(d) => <Support data={d} render={show} />}</Remote>
  async function exportFile() {
    wait(true)
    try {
      const type = options.type || 'machine',
        format = options.format || 'csv'
      const blob = await api(path + '/exports?' + new URLSearchParams({ type, format }))
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = m.code + '-' + type + '.' + format
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
    } catch (e) {
      tell(e.message)
    } finally {
      wait(false)
    }
  }
  const invalidRange =
    (options.from && options.to && options.from > options.to) ||
    (options.from_date && options.to_date && options.from_date > options.to_date)
  const managed = admin && ['planning', 'maintenance'].includes(tab)
  return (
    <>
      {tab === 'exports' && (
        <div className="card live">
          <h2>Export machine data</h2>
          <p>Choose a report and file format for {m.code}.</p>
        </div>
      )}
      <div className="tools">
        {fields.map((k) => (
          <label key={k}>
            {{ type: 'Report', record_type: 'Status' }[k] || pretty(k)}
            {choices[k] ? (
              <Select onChange={(e) => set({ ...options, [k]: e.target.value })}>
                {tab !== 'exports' && (
                  <option value="">
                    {['record_type', 'meter_type'].includes(k) ? 'All' : 'Daily'}
                  </option>
                )}
                {choices[k].map((v) => (
                  <option key={v} value={v}>
                    {{
                      DUE: 'Due',
                      COMPLETED_EVENT: 'Completed',
                      csv: 'CSV',
                      xlsx: 'Excel (.xlsx)',
                      GAS_LPG: 'LPG',
                    }[v] || pretty(v)}
                  </option>
                ))}
              </Select>
            ) : (
              <DatePicker
                type={k.endsWith('date') ? 'date' : 'datetime-local'}
                onChange={(e) => set({ ...options, [k]: e.target.value })}
              />
            )}
          </label>
        ))}
        {managed && (
          <Button primary icon={Plus} onClick={() => edit(tab, { machine_id: id })}>
            Add {labels[tab]}
          </Button>
        )}
        {tab === 'exports' && (
          <Button primary icon={Download} disabled={busy} onClick={exportFile}>
            Download
          </Button>
        )}
      </div>
      {invalidRange ? (
        <p role="alert">Choose an end date after the start date.</p>
      ) : managed ? (
        <section className="card live">
          <Records machineId={id} type={tab} path={read} />
        </section>
      ) : (
        tab !== 'exports' && <Report detail moduleName={tab} key={read} path={read} />
      )}
    </>
  )
}
function Creation({ type, back }) {
  const [params] = useSearchParams()
  const { models, user } = useApp()
  const copy =
    type === 'catalogue' && models.find((m) => m.catalogued && m.id === params.get('copy'))
  const item = copy
    ? { ...copy, id: undefined, model_code: '', display_name: '', copiedFrom: copy.code }
    : {
        machine_id: params.get('machine_id'),
        tenant_id: params.get('tenant_id') || params.get('customer') || user.tenant_id,
        role: params.get('role') || undefined,
        model_id: params.get('model_id'),
      }
  return <Editor panel={{ type, item }} back={back} />
}
const quantityMessage = 'Enter a whole number of 0 or more.'

function PlanQuantity({ value }) {
  const [invalid, setInvalid] = useState(false)
  return (
    <label>
      Planned quantity
      <input
        name="planned_quantity"
        type="number"
        inputMode="numeric"
        required
        min="0"
        step="1"
        defaultValue={value ?? ''}
        aria-invalid={invalid}
        aria-describedby={invalid ? 'quantity-error' : undefined}
        onInput={(e) => setInvalid(!e.currentTarget.validity.valid)}
        onInvalid={(e) => {
          e.preventDefault()
          setInvalid(true)
          if (e.currentTarget.form.querySelector(':invalid') === e.currentTarget)
            e.currentTarget.focus()
        }}
      />
      {invalid && <span id="quantity-error" role="alert">{quantityMessage}</span>}
    </label>
  )
}

function FormFields({ type, x, editing, onPublication }) {
  const app = useApp()
  const {
    admin,
    machines,
    customers,
    models,
    catalogueSeries,
    profiles,
    lifecycle,
    telemetryMode,
  } = useApp()
  const [authType, chooseAuth] = useState('API_KEY')
  const [destination, chooseDestination] = useState('')
  const units = { electricity_kwh: 'kWh', diesel_l: 'L', gas_lpg_kg: 'kg', natural_gas_m3: 'm3' }
  const [record, change] = useState(x.record_type || 'DUE')
  const machinePhoto = <InstallationPhoto x={x} model={models.find((m) => m.id === x.model)} />
  function field(k, kind = 'text', required = false, title = pretty(k), value = x[k]) {
    const props = {
      name: k,
      required,
      defaultValue: value ?? '',
      ...(k === 'username'
        ? {
            pattern: '.*\\S.*',
            autoCapitalize: 'none',
            spellCheck: false,
            placeholder: type === 'customers' ? 'company.admin' : 'operator1',
          }
        : {}),
    }
    return (
      <label key={k}>
        {title}
        {Array.isArray(kind) ? (
          <Select {...props} onChange={k === "published" ? e => onPublication(e.target.value) : undefined}>
            {required && type === "documents" && ["model","machine_id"].includes(k) && <option value="">Choose {title.toLowerCase()}</option>}
            {!required && <option value="">{k === 'replaces_slot' ? 'Keep both documents' : 'None'}</option>}
            {kind.map((o) => (
              <option key={o.id || o} value={o.id || o}>
                {o.code || o.name || scopeLabel(o)}
              </option>
            ))}
          </Select>
        ) : ['date', 'datetime-local'].includes(kind) ? (
          <DatePicker {...props} type={kind} />
        ) : kind === 'textarea' ? (
          <textarea {...props} rows={5} />
        ) : (
          <input
            {...props}
            type={kind}
            min={k === 'due_running_hours' ? 0 : k === 'repeat_days' ? 1 : undefined}
            step={k === 'due_running_hours' ? 0.01 : undefined}
            minLength={kind === 'password' ? 8 : undefined}
            autoComplete={kind === 'password' ? 'new-password' : undefined}
          />
        )}
      </label>
    )
  }
  const toggle = (k, value = true) => (
    <label className="toggle">
      <input name={k} type="checkbox" defaultChecked={x[k] ?? value} />
      {{ is_active: 'Active', sync_enabled: 'Sync automatically' }[k] || pretty(k)}
    </label>
  )
  const [scope, setScope] = useState(
    x.is_general ? 'general' : x.machine_id ? 'machine' : x.model ? 'model' : '',
  )
  const kind = x.doc_type || 'MANUAL'
  switch (type) {
    case 'catalogue':
      return (
        <ModelFields
          model={x}
          models={models}
          editing={editing}
          catalogueSeries={catalogueSeries}
          profiles={profiles}
        />
      )
    case 'password':
      return (
        <>
          {field('current_password', 'password', true)}
          {field('new_password', 'password', true)}
        </>
      )
    case 'customers':
      return <CustomerFields {...{ app, x, editing, PasswordChoice }} />
    case 'machines':
      return !admin ? (
        field('nickname', 'text', true)
      ) : (
        <MachineEditor {...{ x, models, customers, machines, profiles, lifecycle, telemetryMode }} />
      )
    case 'resetLogin':
      return (
        <>
          <p>
            Set a new password for {x.name} ({x.username || x.email}). Their machine access stays
            the same.
          </p>
          <PasswordChoice />
        </>
      )
    case 'users':
      return <UserFields {...{ app, x, editing, PasswordChoice }} />
    case 'permissions':
      return (
        <Remote path={'client/users/' + x.id}>
          {(r) => (
            <div className="account-form">
              <Grants app={app} x={x} profile={r} />
            </div>
          )}
        </Remote>
      )
    case 'planning':
      return (
        <>
          {field('plan_date', 'date', true)}
          {field('planned_recipe_name', 'text', true)}
          <PlanQuantity value={x.planned_quantity} />
        </>
      )
    case 'maintenance': {
      const k = record !== 'COMPLETED_EVENT' ? 'due_at' : 'completed_at',
        date = x[k] ? new Date(x[k]) : null
      return (
        <>
          <small>
            Machine · {machines.find((m) => m.id === x.machine_id)?.code || 'No machine selected'}
          </small>
          {field('title', 'text', true)}
          <label>
            Status
            <Select name="record_type" value={record} onChange={(e) => change(e.target.value)}>
              {x.record_type !== 'COMPLETED_EVENT' && <option value="DUE">Due</option>}
              {x.record_type === 'REMINDER' && <option value="REMINDER">Reminder</option>}
              <option value="COMPLETED_EVENT">Completed</option>
            </Select>
          </label>
          {field(
            k,
            'datetime-local',
            record === 'COMPLETED_EVENT',
            pretty(k),
            date
              ? new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
              : '',
          )}
          {record !== 'COMPLETED_EVENT' &&
            field('due_running_hours', 'number', false, 'Due at running hours')}
          {field('description', 'textarea', false, 'Service notes')}
          {lifecycle && (
            <>
              {field('technician', 'text', false, 'Assigned technician')}
              {field('repeat_days', 'number', false, 'Repeat after completion (days)')}
              <Attachment slot="sheet" title="Service report" stored={x.report} />
            </>
          )}
        </>
      )
    }
    case 'documents':
      return (
        <>
          <label>
            Applies to
            <Select required name="scope" value={scope} onChange={(e) => setScope(e.target.value)}>
              <option value="">Choose who can see this</option>
              <option value="general">All machines</option>
              <option value="model">Machine model</option>
              <option value="machine">Specific machine</option>
            </Select>
          </label>
          {scope === 'machine' && (
            <label className="kb-machine">
              Machine
              <MachinePicker name="machine_id" machines={machines} app={app} defaultValue={x.machine_id} />
            </label>
          )}
          {scope === 'model' && <small>Published changes affect every machine of this model.</small>}
          {scope === 'model' &&
            field(
              'model',
              models
                .filter((m) => m.catalogued || m.code === x.model)
                .map((m) => ({ id: m.code, code: m.code })),
              true,
              'Machine model',
            )}
          <input type="hidden" name="doc_type" value={kind} />
          {scope === 'general' && (
            <small>
              {kind === 'FAQ'
                ? 'All signed-in users can see this FAQ once published.'
                : 'Available on all machines with Documents access.'}
            </small>
          )}
          {kind === 'TROUBLESHOOTING' &&
            field('fault_code', 'text', false, 'Breakdown code (optional)')}
          {scope === 'machine' &&
            kind === 'MANUAL' &&
            field(
              'replaces_slot',
              [
                { id: 'manual', name: 'Operating manual' },
                { id: 'sheet', name: 'Specification sheet' },
              ],
              false,
              'Replace a model PDF for this machine',
            )}
          {field('title', 'text', true, kind === 'FAQ' ? 'Question' : 'Title')}
          {field(
            'content',
            'textarea',
            false,
            kind === 'FAQ' ? 'Answer' : 'Description',
            x.content === x.steps?.join('\n') ? '' : x.content,
          )}
          {kind !== 'TROUBLESHOOTING' && !x.steps?.length ? (
            <input type="hidden" name="steps" value="" />
          ) : (
            field(
              'steps',
              'textarea',
              false,
              'Steps (one per line)',
              Array.isArray(x.steps) ? x.steps.join('\n') : x.steps,
            )
          )}
          {x.file_name && (
            <small>Current PDF: {x.file_name}. Upload a new file to replace it.</small>
          )}
          <PdfInput />
          <div className="kb-settings">
            {' '}
            {field(
              'published',
              [
                { id: 'draft', name: 'Draft' },
                { id: 'published', name: 'Published' },
              ],
              true,
              'Status',
              editing && x.published !== false ? 'published' : 'draft',
            )}
            <details><summary>Advanced options</summary>
            {field(
              'display_order',
              'number',
              true,
              'Display order',
              x.display_order ?? 0,
            )}
            <small>Lower numbers appear first.</small></details>
          </div>
        </>
      )
    case 'contact':
      return [
        'company_name',
        'phone',
        'mobile',
        'email',
        'website',
        'working_hours',
        'address',
      ].map((k) => field(k, k === 'email' ? 'email' : k === 'website' ? 'url' : 'text'))
    case 'connections':
      return editing ? (
        toggle('is_active')
      ) : (
        <>
          {field('name', 'text', true)}
          {field('org_id', 'text', true, 'Organisation ID')}
          {field('cluster_base_url', 'url', true, 'Cluster URL')}
          <label>
            Authentication
            <Select name="auth_type" value={authType} onChange={(e) => chooseAuth(e.target.value)}>
              <option value="API_KEY">API key</option>
              <option value="CLIENT_CREDENTIALS">Client credentials</option>
            </Select>
          </label>
          {authType === 'API_KEY' ? (
            field('api_key', 'password', true, 'API key')
          ) : (
            <>
              {field('client_id', 'text', true, 'Client ID')}
              {field('client_secret', 'password', true, 'Client secret')}
            </>
          )}
        </>
      )
    case 'mappings':
      return (
        <>
          <p>Connect a source tag to the corresponding machine reading.</p>
          {field(
            'model_id',
            models.filter((m) => m.catalogued),
            false,
            'Model (optional for a shared profile)',
          )}
          {field('profile_name', 'text', false, 'Profile name')}
          {field('raw_tag_key', 'text', true, 'Source tag')}
          <label>
            Destination field
            <Select
              required
              name="canonical_field"
              value={destination}
              onChange={(e) => chooseDestination(e.target.value)}
            >
              <option value="">Choose a reading</option>
              {app.mappingFields.map((k) => (
                <option key={k} value={k}>
                  {pretty(k)}
                </option>
              ))}
            </Select>
          </label>
          {units[destination] && (
            <>
              {field(
                'counter_type',
                [
                  { id: 'CUMULATIVE', name: 'Cumulative meter' },
                  { id: 'PER_CYCLE', name: 'Per cycle' },
                ],
                true,
                'Counter type',
                'CUMULATIVE',
              )}
              <input type="hidden" name="unit" value={units[destination]} />
              <small>Output unit: {units[destination]}</small>
            </>
          )}
          {destination && !['run_status', 'current_recipe_name'].includes(destination) && (
            <label>
              Scale factor
              <input type="number" required name="scale_factor" step="0.000001" defaultValue="1" />
            </label>
          )}
        </>
      )
    case 'photo':
      return machinePhoto
    case 'credentials':
      return <p>Issue a new API key for {x.code}? The key is shown only once.</p>
    case 'sync':
      return <p>Request current data for {x.code}?</p>
  }
}
async function saveRecord(type, x, remove, form, admin, models, uploadsEnabled) {
  const editing = !!x.id || ['contact', 'password'].includes(type)
  let method = remove ? 'DELETE' : editing ? 'PATCH' : 'POST'
  let path = routes[type],
    data = Object.fromEntries(new FormData(form))
  if (type === 'resetLogin')
    return api('admin/customer-users/' + x.id + '/password', { password: data.password })
  const files = await collectFiles(form, data, uploadsEnabled)
  const file = data.file
  delete data.file
  for (const input of form.querySelectorAll('input[type=checkbox][name]'))
    data[input.name] = input.checked
  for (const input of form.querySelectorAll('input[type=number]'))
    data[input.name] = input.value === '' ? null : Number(input.value)
  if (type === 'catalogue') {
    const payload = modelPayload(data, x, models)
    if (Object.keys(files).length) {
      payload.files = files
      for (const slot in files)
        delete payload.specifications[slot === 'photo' ? 'image_url' : slot + '_url']
    }
    try {
      return await api(path + (editing ? '/' + x.id : ''), payload, editing ? 'PUT' : 'POST')
    } catch (err) {
      if (err.status === 404)
        throw Error(
          'Model saving is unavailable on this server. Update the admin API and try again.',
        )
      throw err
    }
  }
  if (type === 'photo') {
    if (!('photo' in files)) throw Error('Choose or remove a photo before saving.')
    return api(
      'admin/machines/' + x.id,
      { photo: files.photo, expected_updated_at: x.updated_at },
      'PATCH',
    )
  }
  if (type === 'mappings' && !remove) {
    if (!data.model_id && !data.profile_name?.trim())
      throw Error('Choose a model or enter a shared profile name.')
    if (!data.model_id) delete data.model_id
    if (!data.profile_name?.trim()) delete data.profile_name
  }
  if (type === 'machines' && admin && !remove) {
    if ('photo' in files) data.photo = files.photo
    data = machinePayload(data, x, models)
  }
  if (['maintenance', 'planning'].includes(type)) {
    if (!x.machine_id) throw Error('Select a machine before saving.')
    path = 'admin/machines/' + x.machine_id + '/' + type
    if (editing) data.record_id = x.id
    if (remove) return api(path, { record_id: x.id }, method)
    if (type === 'planning' && (!Number.isInteger(data.planned_quantity) || data.planned_quantity < 0))
      throw Error(quantityMessage)
    if (type === 'maintenance') {
      if ('sheet' in files) data.report = files.sheet
      if (data.record_type !== 'COMPLETED_EVENT' && !data.due_at && data.due_running_hours == null)
        throw Error('Enter a due date or running hours.')
      if (data.completed_at && Date.parse(data.completed_at) > Date.now())
        throw Error('Completion cannot be in the future.')
      if (data.due_at === '') data.due_at = null
    }
    for (const k of ['due_at', 'completed_at'])
      if (data[k]) data[k] = new Date(data[k]).toISOString()
  } else if (['credentials', 'sync'].includes(type)) {
    path = 'admin/machines/' + x.id + '/' + (type === 'sync' ? 'sync-now' : type)
    method = 'POST'
    data = undefined
  } else if (type === 'permissions') {
    if (!data.access)
      throw Error(
        'Wait for permissions to load and select at least one module per assigned machine.',
      )
    return api('client/users/' + x.id + '/permissions', JSON.parse(data.access), 'PUT')
  } else {
    if (x.id && type !== 'contact') path += '/' + x.id
    if (remove) return api(path, undefined, 'DELETE')
    if (type === 'contact') {
      method = 'PUT'
      for (const k in data) if (!data[k]) data[k] = null
    }
    if (type === 'password') method = 'POST'
    if (type === 'customers') data = customerInput(data, editing)
    if (type === 'users' && !editing) {
      if (!x.tenant_id) throw Error('Open a customer to add a user.')
      if (data.access === '') throw Error('Choose at least one module for each assigned machine.')
      data = { ...memberInput(data), tenant_id: x.tenant_id }
    }

    if (type === 'machines' && !admin) path = 'client/machines/' + x.id + '/nickname'
    if (type === 'documents') {
      if (!data.scope || (data.scope === 'machine' && !data.machine_id) || (data.scope === 'model' && !data.model))
        throw Error('Choose who can see this resource before saving.')
      if (editing) method = 'PUT'
      const capability = await api('admin/documents?page_size=1')
      if (!capability.library_ready)
        throw Error('Update the backend and apply migration 0016 before saving documentation.')
      if (file?.size) data.file_name = file.name
      data.is_general = data.scope === 'general'
      data.machine_id = data.scope === 'machine' ? data.machine_id : null
      data.model = data.scope === 'model' ? data.model : null
      delete data.scope
      data.published = data.published === 'published'
      data.display_order = Number(data.display_order)
      data.fault_code = data.fault_code?.trim() || null
      data.replaces_slot = data.replaces_slot || null
      if (data.replaces_slot && !file?.size && !x.file_name)
        throw Error('Upload a replacement PDF.')
      data.steps = data.steps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
      if (!data.content && !data.steps.length && !file?.size && !editing)
        throw Error('Add content, steps or a PDF.')
    }
    if (method === 'PATCH') {
      for (const k in data) {
        const before =
          k === 'model'
            ? x.modelName
            : k === 'plc_details' && x[k]
              ? JSON.stringify(x[k])
              : k === 'commissioning_date'
                ? x[k]?.slice(0, 10)
                : x[k]
        if (['photo', 'installation', 'expected_updated_at'].includes(k)) continue
        if (String(before ?? '') === String(data[k] ?? '')) delete data[k]
        else if (data[k] === '') data[k] = null
      }
      if (data.plc_details) data.plc_details = JSON.parse(data.plc_details)
      if (!Object.keys(data).length) throw Error('No changes to save.')
      if (type === 'machines' && admin && x.updated_at) data.expected_updated_at = x.updated_at
    }
  }
  if (file?.size) data.file_base64 = (await upload(file)).split(',')[1]
  return api(path, data, method)
}
function Editor({ panel, back }) {
  const { open, load, tell, admin, models, uploadsEnabled, set } = useApp(),
    navigate = useNavigate()
  const { type, item: x, remove } = panel
  const fileName = panel.replaceFile && (type === 'catalogue' ? 'asset_' + panel.replaceFile : 'file')
  useEffect(() => {
    if (!fileName) return
    const frame = requestAnimationFrame(() => {
      const input = document.getElementById('live-form')?.elements.namedItem(fileName)
      const zone = input?.closest('.asset-zone')
      const target = zone?.querySelector('.asset-actions button') || input
      target?.focus({ preventScroll: true })
      target?.scrollIntoView({ block: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [fileName])
  const [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [result, display] = useState(null)
  const [publication, setPublication] = useState(x.published ? 'published' : 'draft')
  const page = !!back,
    creating = page || panel.creating
  const [dirty, mark] = useState(false)
  useEffect(() => {
    if (!dirty || result) return
    const warn = (e) => {
      e.preventDefault()
      e.returnValue = ''
    }
    function leave(e) {
      if (
        !page ||
        e.defaultPrevented ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey ||
        e.button !== 0
      )
        return
      const a = e.target.closest('a[href]')
      if (a && !a.target && !window.confirm('Discard your unsaved changes?')) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', leave, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', leave, true)
    }
  }, [dirty, result])
  const title =
    {
      documents:
        (remove ? 'Delete ' : creating ? 'Add ' : 'Edit ') +
        ({ FAQ: 'FAQ', TROUBLESHOOTING: 'troubleshooting guide', MANUAL: 'document' }[x.doc_type] || 'document'),
      password: 'Change password',
      resetLogin: 'Reset password',
      permissions: panel.justCreated ? 'Assign machines to ' + x.name : 'Machine access',
      credentials: 'Issue machine key',
      sync: x.telemetry_mode === 'LIVE' ? 'Sync now' : 'Run simulation',
      photo: 'Machine photo',
    }[type] || (remove ? 'Delete ' : creating ? 'Add ' : 'Edit ') + labels[type]
  function close() {
    if (!busy) {
      if (dirty && !result && !window.confirm('Discard your unsaved changes?')) return
      if (page) navigate(back, { replace: true })
      else open(null)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    wait(true)
    fail('')
    try {
      const fields = new FormData(e.currentTarget)
      if (fileName && !fields.get(fileName)?.size) throw Error('Choose a replacement PDF before saving.')
      const assignedRole = fields.get('role')
      const response = await saveRecord(
        type,
        x,
        remove,
        e.currentTarget,
        admin,
        models,
        uploadsEnabled,
      )
      if (type === 'credentials' || type === 'sync') {
        if (type === 'sync') load().catch((e) => tell(e.message))
        display(response)
        return
      }
      if (type === 'password') {
        await api('auth/logout', undefined, 'POST').catch(() => {})
        clear()
        return
      }
      const refreshMachine = ['machines', 'photo', 'customers', 'users', 'permissions'].includes(
        type,
      )
      let refreshFailed = false
      if (refreshMachine) {
        try {
          await load()
        } catch {
          refreshFailed = true
        }
      }
      // These lists load separately. Invalidate them as soon as the write succeeds,
      // without waiting on a full directory reload or keeping deleted rows actionable.
      const machineRecord = type === 'planning' || type === 'maintenance'
      if (machineRecord) set((db) => ({ ...db, recordRevision: crypto.randomUUID() }))
      if (type === 'documents') set((db) => ({ ...db, revision: crypto.randomUUID() }))
      if (creating && type === 'machines' && !page && !refreshFailed) {
        mark(false)
        display({
          id: response?.id || response?.machine_id,
          serial: fields.get('serial_number').trim(),
          model: fields.get('model'),
          model_id: fields.get('model_id'),
          customer: fields.get('tenant_id'),
        })
        return
      }
      open(null)
      const buyer = response?.tenant?.id || response?.data?.tenant?.id
      if (panel.creating && type === 'customers' && buyer && !refreshFailed)
        navigate('/customers/' + buyer)
      else if (page && type === 'users' && admin && x.tenant_id && !refreshFailed)
        navigate('/customers/' + x.tenant_id + '?tab=users', { replace: true })
      else if (page)
        navigate(
          type === 'machines' && response?.id && !refreshFailed
            ? '/machines/' + response.id
            : type === 'catalogue' && response?.id
              ? '/catalogue?model=' + encodeURIComponent(response.id)
              : type === 'customers' && buyer && !refreshFailed
                ? '/customers/' + buyer
                : back,
          {
            replace: true,
          },
        )
      if (
        type === 'users' &&
        creating &&
        assignedRole === 'CLIENT_USER' &&
        response?.id &&
        !refreshFailed
      ) {
        open({
          type: 'permissions',
          justCreated: true,
          item: { ...response, tenant_id: x.tenant_id },
        })
      }
      tell(pretty(labels[type] || type) + (remove ? ' deleted' : creating ? ' created' : ' saved'))
      if (!refreshMachine && !machineRecord && type !== 'documents') {
        try {
          await load()
        } catch {
          refreshFailed = true
        }
      }
      if (refreshFailed) tell('Saved. Reload to refresh your data.')
    } catch (err) {
      fail(err.message)
    } finally {
      wait(false)
    }
  }
  const buttons = (
    <>
      <Button onClick={close} disabled={busy}>
        {panel.justCreated ? 'Skip for now' : 'Cancel'}
      </Button>
      <Button type="submit" form="live-form" primary={!remove} danger={remove} disabled={busy}>
        {busy
          ? remove
            ? 'Deleting…'
            : 'Saving…'
          : remove
            ? 'Delete'
            : type === 'documents'
              ? publication === 'published'
                ? x.published ? 'Save changes' : 'Publish'
                : x.published ? 'Unpublish and save draft' : 'Save draft'
              : creating
                ? type === 'machines' ? 'Register machine' : 'Create ' + labels[type]
              : ['credentials', 'sync'].includes(type)
                ? title
                : 'Save changes'}
      </Button>
    </>
  )
  function markChanged() {
    mark(true)
    if (
      ['catalogue', 'machines', 'maintenance', 'planning', 'customers', 'users', 'permissions'].includes(type)
    )
      fail('')
  }
  const form = (
    <form onChange={markChanged} id="live-form" className="editor" onSubmit={submit}>
      <div className="fields">
        {page && type === 'customers' && (
          <p>Register the company before adding its machines. Required fields are marked with *.</p>
        )}
        {remove ? (
          <p>
            Delete {x.title || x.name || x.planned_recipe_name || x.raw_tag_key || labels[type]}?{' '}
            {type === 'documents' && (x.is_general || x.model)
              ? 'This removes it from ' + (x.is_general ? 'all machines.' : 'all machines of model ' + x.model + '.')
              : type === 'users'
              ? 'This user will lose access to their assigned machines.'
              : 'This action cannot be undone here.'}
          </p>
        ) : (
          <PickerChange.Provider value={markChanged}>
            <FormFields type={type} x={x} editing={!creating} onPublication={setPublication} />
          </PickerChange.Provider>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      <footer>{buttons}</footer>
    </form>
  )
  return page ? (
    <section className="create">
      <Head title={title} />
      {form}
    </section>
  ) : (
    <Drawer
      kind={
        remove || type === 'sync'
          ? 'confirm'
          : ['permissions', 'catalogue', 'customers', 'machines'].includes(type)
            ? 'wide-panel'
            : ''
      }
      title={fileName ? (type === 'catalogue'
        ? 'Replace ' + (panel.replaceFile === 'manual' ? 'operating manual' : 'specification sheet') + ' for all ' + x.code + ' machines'
        : 'Replace PDF · ' + x.title) : result && type === 'machines' ? 'Machine registered' : title}
      close={close}
    >
      {result && type === 'machines' ? (
        <div className="registration-success">
          <strong>{result.model} · {result.serial}</strong>
          <p>Monitoring is off. You can set it up in machine settings.</p>
          {result.id && (
            <Button primary onClick={() => { open(null); navigate('/machines/' + result.id) }}>
              View machine
            </Button>
          )}
          <Button onClick={() => {
            display(null)
            open({ type: 'machines', creating: true, item: { customer: result.customer, model_id: result.model_id } })
          }}>Add another machine</Button>
          <Button onClick={close}>Done</Button>
        </div>
      ) : result ? (
        <div className="fields">
          {type === 'credentials' ? (
            <label>
              Copy this key before closing
              <textarea readOnly value={result.api_key} onFocus={(e) => e.target.select()} />
            </label>
          ) : (
            <Data data={result} />
          )}
          <Button onClick={close}>Done</Button>
        </div>
      ) : (
        form
      )}
    </Drawer>
  )
}
createRoot(document.getElementById('root')).render(
  <BrowserRouter>{window.location.pathname === '/setup' ? <Setup /> : <App />}</BrowserRouter>,
)
