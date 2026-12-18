import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useLayoutEffect,
} from 'react'
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useParams,
  useLocation,
  useSearchParams,
} from 'react-router-dom'
import {
  Users,
  Factory,
  Layers,
  BookOpen,
  LifeBuoy,
  MessagesSquare,
  Headphones,
  Sun,
  Moon,
  LogOut,
  Search,
  Menu,
  X,
  Eye,
  EyeOff,
  Plus,
  ChevronRight,
  ChevronLeft,
  Check,
  Copy,
  RefreshCw,
  ArrowRight,
  ArrowUpRight,
  Trash2,
  Pencil,
  Boxes,
  ArrowDownUp,
  LockKeyhole,
  UserRound,
  PanelLeftClose,
  PanelLeftOpen,
  FilePlus2,
  Wrench,
  CircleHelp,
  ScanLine,
  Download,
  FileText,
  Phone,
  MapPin,
  Building2,
  Mail,
  Globe,
  Clock,
  CheckCircle2,
  ArrowLeft,
  ChevronDown,
  FolderOpen,
} from 'lucide-react'
import '@fontsource-variable/geist'
import './style.css'
import './workspace.css'

import { api, clear, login, buyerPayload, workspace, list, rows } from './api'
import './live.css'
import './mobile.css'
import { DetailNav, Sections, title as detailLabel } from './Details'
const sections = [
  ['fleet', 'Fleet overview', Boxes],
  ['customers', 'Customers', Users],
  ['machines', 'Machines', Factory],
  ['catalogue', 'Catalogue', Layers],
  ['events', 'Events', ScanLine],
  ['documents', 'Documents', BookOpen],
  ['contact', 'Contact us', Headphones],
  ['connections', 'Connections', Layers],
  ['mappings', 'Tag mappings', ArrowDownUp],
  ['account', 'Account', UserRound],
]
const labels = {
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
  permissions: 'permissions',
  credentials: 'machine key',
  sync: 'sync',
}
const Context = createContext(null)
const useApp = () => useContext(Context)
const get = (list, id) => list.find((o) => o.id === id)
function Button({
  icon: Icon,
  children,
  primary,
  danger,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      className={['btn', primary ? 'primary' : '', danger ? 'danger' : '', className].join(' ')}
    >
      {Icon && <Icon />}
      {children}
    </button>
  )
}
function IconBtn({ icon: Icon, label, ...props }) {
  return (
    <button type="button" className="icon" title={label} aria-label={label} {...props}>
      <Icon />
    </button>
  )
}
function Brand() {
  return (
    <span className="wordmark">
      <span className="symbol" aria-hidden="true" />
      <span>Vinodrai</span>
    </span>
  )
}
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
            <h1>Welcome back</h1>
            <p>Sign in to Vinodrai Admin</p>
          </div>
          <label>
            Username
            <div className="secret">
              <UserRound />
              <input
                name="username"
                type="text"
                autoCapitalize="none"
                spellCheck={false}
                pattern=".*\S.*"
                autoComplete="username"
                placeholder="Enter username"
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
function Drawer({ title, close, children }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && e.clientX < ref.current.getBoundingClientRect().left)
          close()
      }}
    >
      <header>
        <h2>{title}</h2>
        <IconBtn label="Close" icon={X} onClick={close} />
      </header>
      {children}
    </dialog>,
    document.body,
  )
}
function PhoneNav({ admin, section, openMenu }) {
  const links = admin ? ['fleet', 'customers', 'machines'] : ['machines', 'account']
  return (
    <div role="navigation" aria-label="Quick access" className="phone-nav">
      {links.map((key) => {
        const [, name, Icon] = sections.find(([id]) => id === key)
        return (
          <NavLink key={key} to={'/' + key}>
            <Icon />
            {key === 'fleet' ? 'Fleet' : name}
          </NavLink>
        )
      })}
      <button
        type="button"
        className={!links.includes(section) ? 'active' : ''}
        aria-label="Open menu"
        onClick={openMenu}
      >
        <Menu />
        More
      </button>
    </div>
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
  const load = () =>
    workspace().then((data) => {
      fail('')
      set(data)
      return data
    })
  useEffect(() => {
    function out() {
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
      if (e.key === 'Escape') expand(false)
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
      [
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
        {menu && <button className="scrim" aria-label="Close menu" onClick={() => expand(false)} />}
        <aside>
          <div className="rail-header">
            <Link
              to="/customers"
              className="brand"
              aria-label="Vinodrai"
              onClick={() => expand(false)}
            >
              <Brand />
            </Link>
            <IconBtn
              className="icon dismiss-menu"
              label="Close navigation"
              icon={X}
              onClick={() => expand(false)}
            />
            <IconBtn
              className="icon collapse"
              label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
              icon={compact ? PanelLeftOpen : PanelLeftClose}
              onClick={() => {
                localStorage.compactRail = compact ? 'no' : 'yes'
                collapse(!compact)
              }}
            />
          </div>
          <button
            className="find"
            aria-label="Search workspace"
            title="Search workspace"
            onClick={() => {
              expand(false)
              edit('search')
            }}
          >
            <Search />
            <span>Search</span>
            <kbd>⌘ K</kbd>
          </button>
          <nav>
            {sections
              .filter(([k]) => db.admin || ['machines', 'account'].includes(k))
              .map(([key, name, Icon], i) => (
                <React.Fragment key={key}>
                  {[0, 5, 7].includes(i) && (
                    <h4>{{ 0: 'Workspace', 5: 'Support', 7: 'Settings' }[i]}</h4>
                  )}
                  <NavLink
                    aria-label={name}
                    title={name}
                    to={'/' + key}
                    onClick={() => expand(false)}
                  >
                    <Icon />
                    <span>{name}</span>
                  </NavLink>
                </React.Fragment>
              ))}
          </nav>
          <div className="rail-art" aria-hidden="true" />
          <div className="profile">
            <span className="avatar">{db.user.name?.[0] || 'V'}</span>
            <div>
              <b>{db.user.name || db.user.username || db.user.email}</b>
              <small>{pretty(db.user.role)}</small>
            </div>
            <IconBtn
              icon={LogOut}
              label="Sign out"
              onClick={async () => {
                try {
                  await api('auth/logout', undefined, 'POST')
                  clear()
                } catch {
                  clear()
                }
              }}
            />
          </div>
        </aside>
        <main inert={menu}>
          <header className="bar">
            <IconBtn icon={Menu} label="Open menu" onClick={() => expand(true)} />
            {!pathname.split('/')[2] && (
              <IconBtn
                className="icon phone-search"
                icon={Search}
                label="Search workspace"
                onClick={() => edit('search')}
              />
            )}
            {pathname.split('/')[2] && (
              <Link className="parent" aria-label="Back" replace to={back}>
                <ArrowLeft />
              </Link>
            )}
            <div ref={slot} className="heading-slot" />
            <IconBtn
              label={dark ? 'Light mode' : 'Dark mode'}
              icon={dark ? Sun : Moon}
              onClick={() => theme(!dark)}
            />
          </header>
          <div className="page" key={pathname}>
            <Routes>
              <Route path="/machines" element={<Machines />} />
              <Route path="/machines/:id" element={<Machine />} />
              <Route path="/account" element={<Account />} />
              {db.admin && (
                <>
                  <Route path="/customers" element={<Customers />} />
                  <Route path="/customers/:id" element={<Customer />} />
                  <Route path="/catalogue" element={<Catalogue />} />
                  {['fleet', 'events', 'documents', 'contact', 'connections', 'mappings'].map(
                    (k) => (
                      <Route key={k} path={'/' + k} element={<Area type={k} />} />
                    ),
                  )}
                </>
              )}
              {(db.admin
                ? [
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
                element={<Navigate to={db.admin ? '/customers' : '/machines'} replace />}
              />
            </Routes>
          </div>
          {!pathname.endsWith('/new') && (
            <PhoneNav section={section} admin={db.admin} openMenu={() => expand(true)} />
          )}
        </main>
        {panel && (panel.type === 'search' ? <Finder /> : <Editor panel={panel} />)}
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
function SearchField({ value, set, placeholder }) {
  return (
    <div className="search">
      <Search />
      <input
        type="search"
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault()
        }}
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  )
}
function Tabs({ items, value, set }) {
  return (
    <div className="tabs">
      {items.map(([v, name, n]) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => set(v)}>
          {name}
          {n != null && <span>{n}</span>}
        </button>
      ))}
    </div>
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
function MetricDrawing({ index }) {
  const heights = [
    [1, 1, 2, 3, 2, 1],
    [1, 2, 2, 1, 2, 3],
    [2, 1, 3, 2, 3, 2],
    [1, 2, 1, 2, 1, 1],
  ][index]
  return (
    <svg className="metric-art" aria-hidden="true" viewBox="0 0 130 90">
      <g fill="none" stroke="currentColor" strokeWidth=".7">
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            opacity=".21"
            d={'M0 ' + (34 + 13 * i) + 'l140 -70 M0 ' + (13 * i - 38) + 'l140 70'}
          />
        ))}
        {heights.map((height, i) => {
          const x = 64 + 20 * ((i % 3) - Math.floor(i / 3)),
            y = 47 + 10 * ((i % 3) + Math.floor(i / 3))
          return (
            <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
              {Array.from({ length: height }, (_, j) => (
                <g key={j} transform={'translate(0 ' + -14 * j + ')'}>
                  <path d="M-18 0V-12L0 -21L18 -12V0L0 9Z" fill="var(--surface)" />
                  <path d="M-18 0V-12L0 -3V9Z" fill="currentColor" fillOpacity=".16" />
                  <path d="M18 0V-12L0 -3V9Z" fill="currentColor" fillOpacity=".42" />
                  <path d="M-18 -12L0 -21L18 -12L0 -3Z" fill="currentColor" fillOpacity=".06" />
                </g>
              ))}
            </g>
          )
        })}
      </g>
    </svg>
  )
}
function Customers() {
  const { customers, machines, edit, model } = useApp()
  const [q, search] = useState(''),
    [tab, filter] = useState('all'),
    [page, go] = useState(0),
    [order, sort] = useState(false)
  const active = customers.filter((c) => c.active).length,
    assigned = machines.filter((m) => m.customer).length
  const results = customers.filter(
    (c) =>
      match(q, c.name, c.person, c.phone, c.email) &&
      (tab === 'all' || c.active === (tab === 'active')),
  )
  if (order) results.sort((a, b) => a.name.localeCompare(b.name))
  const index = Math.min(page, Math.max(0, Math.ceil(results.length / 8) - 1))
  return (
    <>
      <Head title="Customers">
        <Button primary icon={Plus} onClick={() => edit('customers')}>
          Add customer
        </Button>
      </Head>
      <div className="stats">
        {[
          [Users, 'Total customers', customers.length],
          [CheckCircle2, 'Active customers', active],
          [Boxes, 'Assigned machines', assigned],
          [ScanLine, 'Available machines', machines.length - assigned],
        ].map(([Icon, label, n], i) => (
          <div key={label}>
            <small>
              <Icon />
              {label}
            </small>
            <strong>{n}</strong>
            <MetricDrawing index={i} />
          </div>
        ))}
      </div>
      <section className="card directory">
        <div className="tools">
          <Tabs
            items={[
              ['all', 'All', customers.length],
              ['active', 'Active', active],
              ['inactive', 'Inactive', customers.length - active],
            ]}
            value={tab}
            set={(t) => {
              filter(t)
              go(0)
            }}
          />
          <SearchField
            value={q}
            set={(v) => {
              search(v)
              go(0)
            }}
            placeholder="Search customers"
          />
        </div>
        <div className="customer-row cols">
          <button
            onClick={() => {
              sort(!order)
              go(0)
            }}
          >
            Customer <ArrowDownUp size={14} />
          </button>
          <span>Contact email</span>
          <span>Contact</span>
          <span>Machines</span>
          <span>Status</span>
          <span />
        </div>
        {results.slice(index * 8, index * 8 + 8).map((c) => {
          const units = machines.filter((m) => m.customer === c.id)
          return (
            <div className="customer-row record" key={c.id}>
              <Link to={'/customers/' + c.id} className="cell">
                <Avatar item={c} />
                <div>
                  <b>{c.name}</b>
                </div>
              </Link>
              <span className="user-name">{c.email || '—'}</span>
              <div className="contact">
                <span>{c.person || '—'}</span>
                <small>{c.phone}</small>
              </div>
              <span
                className="units"
                title={units.map((m) => m.code + ' · ' + model(m.model).name).join(', ')}
              >
                <Factory />
                {units.length}
              </span>
              <Status active={c.active} />
              <div className="row-buttons">
                <IconBtn
                  icon={Pencil}
                  label={'Edit ' + c.name}
                  onClick={() => edit('customers', c)}
                />
                <ChevronRight />
              </div>
            </div>
          )
        })}
        {!results.length && (
          <Empty text={customers.length ? 'No matching customers' : 'No customers yet'} />
        )}
        <footer>
          <span>
            {results.length ? index * 8 + 1 : 0}–{Math.min(results.length, index * 8 + 8)} of{' '}
            {results.length} customers
          </span>
          <div className="buttons">
            <IconBtn
              label="Previous page"
              icon={ChevronLeft}
              disabled={!index}
              onClick={() => go(index - 1)}
            />
            <b>{index + 1}</b>
            <IconBtn
              label="Next page"
              icon={ChevronRight}
              disabled={(index + 1) * 8 >= results.length}
              onClick={() => go(index + 1)}
            />
          </div>
        </footer>
      </section>
    </>
  )
}
function Art({ model }) {
  return (
    <div className={'art ' + (model?.image?.startsWith('/') ? 'product' : '')}>
      {model?.image ? <img src={model.image} alt="" /> : <Factory />}
    </div>
  )
}
function MachineImage({ machine: m, model: p }) {
  const family = String(p.series)
    .toUpperCase()
    .replace(/ SERIES$/, '')
  const image =
    m.photo_url ||
    m.image_url ||
    p.image ||
    {
      EN: '/EN-1000.png',
      CLAMSHELL: '/CS-5000.png',
      DUROLINE: '/Duroline.png',
      'THREE ARM': '/3-Arm.png',
    }[family]
  return <Art model={{ image }} />
}
function Grid({ units }) {
  const { model, series, customer, edit, admin, manager } = useApp()
  return units.length ? (
    <div className="cards">
      {units.map((m) => {
        const p = model(m.model)
        return (
          <article className="card unit" key={m.id}>
            <MachineImage machine={m} model={p} />
            <section>
              <div className="between">
                <Link to={'/machines/' + m.id}>
                  <h2>{m.code}</h2>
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
                {series(p.series)} · {p.name}
              </p>
              <small>
                {[
                  typeof (m.is_online ?? m.online) === 'boolean'
                    ? (m.is_online ?? m.online)
                      ? 'Online'
                      : 'Offline'
                    : m.online_status,
                  m.run_state,
                  admin && m.sync_enabled === false ? 'Sync disabled' : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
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
      })}
    </div>
  ) : (
    <Empty text="No machines" />
  )
}
function Options({ items }) {
  return items.map((x) => (
    <option key={x.id} value={x.id}>
      {x.name}
    </option>
  ))
}
function Machines() {
  const { machines, customers, model, series, families, edit, admin, manager, load, tell } =
    useApp()
  const [q, search] = useState(''),
    [tab, filter] = useState('all'),
    [family, pick] = useState('')
  const units = machines.filter(
    (m) =>
      (!family || model(m.model).series === family) &&
      match(
        q,
        m.code,
        m.nickname,
        model(m.model).name,
        series(model(m.model).series),
        get(customers, m.customer)?.name,
      ) &&
      (tab === 'all' || !!m.customer === (tab === 'assigned')),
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
      <div className="tools">
        <Tabs
          items={[
            ['all', 'All', machines.length],
            ['assigned', 'Assigned'],
            ['free', 'Available'],
          ]}
          value={tab}
          set={filter}
        />
        <select aria-label="Series" value={family} onChange={(e) => pick(e.target.value)}>
          <option value="">All series</option>
          <Options items={families} />
        </select>
        <SearchField value={q} set={search} placeholder="Search machines" />
      </div>
      <Grid units={units} />
      {manager && <UsersList />}
    </>
  )
}
function Finder() {
  const { customers, machines, model, open } = useApp()
  const [q, set] = useState('')
  useEffect(() => {
    document.querySelector('dialog input')?.focus()
  }, [])
  const close = () => open(null)
  const items = [
    ...customers.map((c) => [c.name, c.email, '/customers/' + c.id]),
    ...machines.map((m) => [m.code, model(m.model).name, '/machines/' + m.id]),
  ]
  const results = items.filter((row) => match(q, ...row.slice(0, 2)))
  return (
    <Drawer title="Search" close={close}>
      <section className="fields finder-results">
        <SearchField value={q} set={set} placeholder="Customers and machines" />
        {results.map(([title, desc, to]) => (
          <Link key={to} className="between" to={to} onClick={close}>
            <b>{title}</b>
            <small>{desc}</small>
          </Link>
        ))}
        {!results.length && <Empty />}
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
      set(
        Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) =>
          String(10000000 + (n % 90000000)),
        ),
      )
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
const modules = [
  'PRODUCTION',
  'RECIPES',
  'PLANNING',
  'MAINTENANCE',
  'ENERGY',
  'BREAKDOWNS',
  'MANUALS',
  'REPORTS_EXPORT',
]
const pretty = (s) =>
  String(s)
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase())
const safe = (k) =>
  !/(password|secret|token|api_key|base64|signed_url|photo_url|image_url)/i.test(k)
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
    ([k]) => safe(k) && !['pagination', 'id', 'machine_id', 'tenant_id'].includes(k),
  )
  return (
    <div className="values">
      {fields.map(([k, v]) => (
        <div key={k} className={typeof v === 'object' && v ? 'wide' : ''}>
          <small>{detailLabel(k)}</small>
          {show(v)}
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
    set(null)
    ;(all ? list(path) : api(path))
      .then((value) => {
        if (active) set({ value })
      })
      .catch((e) => {
        if (active) set({ error: e.message })
      })
    return () => {
      active = false
    }
  }, [path, retry, revision, all])
  if (!result) return <small>Loading…</small>
  if (result.error)
    return (
      <div role="alert">
        {result.error} <button onClick={() => again(retry + 1)}>Retry</button>
      </div>
    )
  return children ? children(result.value) : <Data data={result.value} />
}
function Report({ path, detail = false }) {
  const [page, set] = useState(1)
  return (
    <Remote path={path + (path.includes('?') ? '&' : '?') + 'page=' + page}>
      {(d) => {
        const p = d.pagination
        return (
          <>
            {detail ? <Sections value={d} render={show} heading="Summary" /> : <Data data={d} />}
            {p && (
              <footer>
                <Button disabled={page === 1} onClick={() => set(page - 1)}>
                  Previous
                </Button>
                Page {page}
                <Button
                  disabled={
                    !(
                      p.has_next ??
                      p.has_more ??
                      page <
                        (p.total_pages ??
                          Math.ceil((p.total ?? p.total_count) / (p.page_size || 20)))
                    )
                  }
                  onClick={() => set(page + 1)}
                >
                  Next
                </Button>
              </footer>
            )}
          </>
        )
      }}
    </Remote>
  )
}
function Actions({ type, item, canDelete = false }) {
  const { edit, remove } = useApp()
  return (
    <div className="buttons">
      <IconBtn icon={Pencil} label={'Edit ' + labels[type]} onClick={() => edit(type, item)} />
      {canDelete && (
        <IconBtn
          icon={Trash2}
          label={'Delete ' + labels[type]}
          onClick={() => remove(type, item)}
        />
      )}
    </div>
  )
}
function UsersList({ buyer }) {
  const { admin, edit } = useApp()
  return (
    <section className="card collection spaced">
      <div className="between">
        <h2>{buyer ? 'Access management' : 'Users'}</h2>
        {buyer && (
          <Button icon={Plus} onClick={() => edit('users', { tenant_id: buyer })}>
            Add user
          </Button>
        )}
      </div>
      <Remote path={'client/users' + (buyer ? '?tenant_id=' + buyer : '')}>
        {(d) =>
          rows(d).length ? (
            rows(d).map((u) => (
              <div className="item access-row" key={u.id}>
                <div className="grow">
                  <b>{u.name}</b>
                  <small>
                    {u.username || u.email} · {pretty(u.role)}
                  </small>
                </div>
                {u.role === 'CLIENT_USER' && (
                  <Button
                    onClick={() => edit('permissions', { ...u, tenant_id: buyer || u.tenant_id })}
                  >
                    Access
                  </Button>
                )}
                {(u.role === 'CLIENT_USER' || (admin && u.role === 'CLIENT_ADMIN')) && (
                  <Actions type="users" item={u} canDelete />
                )}
              </div>
            ))
          ) : (
            <Empty text="No users" />
          )
        }
      </Remote>
    </section>
  )
}
function Customer() {
  const { customer, machines, edit } = useApp(),
    { id } = useParams(),
    c = customer(id)
  const [params] = useSearchParams()
  const current = params.get('tab') === 'users' ? 'users' : 'machines'
  const units = machines.filter((m) => m.customer === id)
  if (!c) return <Empty text="Customer not found" />
  return (
    <>
      <Head title={c.name}>
        <Button icon={Pencil} onClick={() => edit('customers', c)}>
          Edit customer
        </Button>
        <Button primary icon={Plus} onClick={() => edit('machines', { customer: id })}>
          Add machine
        </Button>
      </Head>
      <section className="card identity-card">
        <Remote path={'admin/buyers/' + id}>
          {(d) => {
            const b = d.tenant || d.buyer || d.data || d,
              email = b.contact_email ?? c.email,
              phone = b.contact_phone ?? c.phone
            return (
              <div className="identity-details buyer-summary">
                <div className="lead">
                  <Avatar item={c} />
                  <div>
                    <small>Primary contact</small>
                    <b>{b.contact_name || c.person || '—'}</b>
                  </div>
                </div>
                <div>
                  <small>Company email</small>
                  {email ? <a href={'mailto:' + email}>{email}</a> : '—'}
                </div>
                <div>
                  <small>Phone</small>
                  {phone ? <a href={'tel:' + phone}>{phone}</a> : '—'}
                </div>
                <div>
                  <small>Account</small>
                  <Status active={b.is_active ?? c.active} />
                </div>
              </div>
            )
          }}
        </Remote>
        <DetailNav tabs={['machines', 'users']} current={current} count={units.length} />
      </section>
      <div className="customer-content">
        {current === 'users' ? <UsersList buyer={id} /> : <Grid units={units} />}
      </div>
    </>
  )
}
function Catalogue() {
  const { families, models } = useApp()
  return (
    <>
      <Head title="Catalogue" />
      <div className="catalogue-grid">
        {families.map((s) => (
          <section className="card collection" key={s.id}>
            <div className="between">
              <h2>{s.name}</h2>
            </div>
            {models
              .filter((p) => p.series === s.id)
              .map((p) => (
                <details className="entry" key={p.id}>
                  <summary>
                    {p.name} <ChevronDown />
                  </summary>
                  <Data data={p.specs || p} />
                </details>
              ))}
          </section>
        ))}
      </div>
      {!models.length && <Empty text="No models" />}
    </>
  )
}
const routes = {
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
function Area({ type }) {
  const { edit, machines, models } = useApp()
  const [filter, set] = useState(''),
    [event, change] = useState('')
  const path = routes[type],
    title = sections.find(([k]) => k === type)[1]
  const collection = ['documents', 'connections', 'mappings'].includes(type)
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
                filter ? { [type === 'mappings' ? 'model_id' : 'machine_id']: filter } : {},
              )
            }
          >
            Add {labels[type]}
          </Button>
        )}
      </Head>
      {['events', 'documents', 'mappings'].includes(type) && (
        <div className="tools">
          <select aria-label="Filter" value={filter} onChange={(e) => set(e.target.value)}>
            <option value="">All {type === 'mappings' ? 'models' : 'machines'}</option>
            {(type === 'mappings' ? models : machines).map((m) => (
              <option key={m.id} value={m.id}>
                {m.code || m.name}
              </option>
            ))}
          </select>
          {type === 'events' && <SearchField placeholder="Event type" value={event} set={change} />}
        </div>
      )}
      <section className="card live">
        {type === 'fleet' && <Remote path={path} />}
        {type === 'events' && (
          <Report
            key={filter + event}
            path={
              path +
              '?' +
              new URLSearchParams({
                ...(filter && { machine_id: filter }),
                ...(event && { event_type: event.toUpperCase() }),
              })
            }
          />
        )}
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
                  <Data data={c} />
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
  const { machine, tell } = useApp()
  return (
    <Remote path={path} all={!['connections', 'mappings'].includes(type)}>
      {(r) => {
        const items = rows(r)
        return items.length ? (
          items.map((v, i) => {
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
                      {v.title || v.planned_recipe_name || v.name || v.raw_tag_key || pretty(type)}{' '}
                      <ChevronDown />
                    </b>
                    <small>
                      {[
                        machine(v.machine_id)?.code,
                        v.plan_date,
                        v.record_type,
                        v.doc_type,
                        v.canonical_field,
                        v.org_id,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </summary>
                  <Data data={v} />
                </details>
                {type === 'documents' &&
                  (v.file_url ||
                    v.file_path ||
                    v.has_file ||
                    v.has_pdf ||
                    v.pdf_path ||
                    v.file_size ||
                    v.file_bucket ||
                    v.download_url ||
                    v.storage_path ||
                    v.file_name ||
                    v.file_key ||
                    v.pdf_url ||
                    v.content_type === 'application/pdf') && (
                    <IconBtn
                      label="Download PDF"
                      icon={Download}
                      onClick={() => download(v.id).catch((e) => tell(e.message))}
                    />
                  )}
                {item.id &&
                  (type === 'mappings' ? (
                    <DeleteMapping item={item} />
                  ) : (
                    <Actions type={type} item={item} canDelete={type !== 'connections'} />
                  ))}
              </div>
            )
          })
        ) : (
          <Empty text="No records" />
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
            role: pretty(user.role),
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
  const online = m.is_online ?? m.online
  const connection = typeof online === 'boolean' ? (online ? 'Online' : 'Offline') : m.online_status
  return (
    <section className="card identity-card">
      <div className="identity-details">
        <div className="lead">
          <MachineImage machine={m} model={p} />
          <div>
            <small>{p.series === 'Other' ? 'Model' : p.series}</small>
            <b>{p.name}</b>
            {m.nickname && <small>{m.nickname}</small>}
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
          {connection ? (
            <span
              className={'badge ' + (String(connection).toLowerCase() === 'online' ? 'green' : '')}
            >
              {pretty(connection)}
            </span>
          ) : (
            '—'
          )}
        </div>
        <div>
          <small>Machine state</small>
          {pretty(m.run_state || m.status || '—')}
        </div>
        {admin && typeof m.sync_enabled === 'boolean' && (
          <div>
            <small>Auto sync</small>
            {m.sync_enabled ? 'Enabled' : 'Disabled'}
          </div>
        )}
      </div>
      <DetailNav tabs={tabs} current={current} />
    </section>
  )
}
function Machine() {
  const { admin, manager, machine, edit, permissions } = useApp(),
    { id } = useParams(),
    m = machine(id)
  const [params, query] = useSearchParams(),
    tab = params.get('tab') || 'overview'
  if (!m) return <Empty text="Machine not found" />
  const allowed = Array.isArray(permissions)
    ? permissions.every((p) => typeof p === 'string')
      ? permissions
      : permissions.find((p) => p.machine_id === id)?.allowed_modules || []
    : null
  const tabs = [
    'overview',
    'production',
    'recipes',
    'planning',
    'maintenance',
    'energy',
    'breakdowns',
    'support',
    'exports',
    ...(admin ? ['events', 'audit-logs', 'documents', 'settings'] : []),
  ].filter(
    (k) =>
      !allowed ||
      admin ||
      manager ||
      k === 'overview' ||
      allowed.includes({ support: 'MANUALS', exports: 'REPORTS_EXPORT' }[k] || k.toUpperCase()),
  )
  return (
    <>
      <Head title={m.code}>
        {(admin || manager) && (
          <Button icon={Pencil} onClick={() => edit('machines', m)}>
            Edit machine
          </Button>
        )}
        {admin && (
          <Button
            primary
            icon={RefreshCw}
            disabled={m.sync_enabled === false}
            onClick={() => edit('sync', m)}
          >
            Sync now
          </Button>
        )}
      </Head>
      <MachineSummary m={m} tabs={tabs} current={tabs.includes(tab) ? tab : 'overview'} />
      <section className="machine-content">
        {tabs.includes(tab) ? (
          <MachineTab key={tab} tab={tab} m={m} />
        ) : (
          <Empty text="Module unavailable" />
        )}
      </section>
    </>
  )
}
function MachineTab({ tab, m }) {
  const { admin, edit, tell } = useApp(),
    id = m.id,
    path = 'machines/' + id
  const [options, set] = useState({}),
    [busy, wait] = useState(false)
  const fields =
    {
      planning: ['from_date', 'to_date'],
      production: ['from', 'to'],
      recipes: ['from', 'to'],
      energy: ['granularity', 'meter_type', 'from', 'to'],
      maintenance: ['record_type'],
      breakdowns: ['active_only', 'from', 'to'],
      exports: ['type', 'format'],
    }[tab] || []
  const choices = {
    granularity: ['cycle', 'hour', 'day'],
    meter_type: ['ELECTRICITY', 'DIESEL', 'GAS_LPG'],
    record_type: ['DUE', 'COMPLETED_EVENT'],
    active_only: ['true', 'false'],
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
    const summary = {
      serial_number: m.code,
      model: m.modelName,
      nickname: m.nickname,
      run_state: m.run_state,
      online: m.online,
      is_online: m.is_online,
      online_status: m.online_status,
      sync_enabled: admin ? m.sync_enabled : undefined,
    }
    return (
      <Remote path={path}>
        {(d) => <Sections value={d} summary={summary} render={show} heading="Machine details" />}
      </Remote>
    )
  }
  if (tab === 'settings')
    return (
      <>
        <div className="tools">
          <Button onClick={() => edit('photo', m)}>Upload photo</Button>
          <Button onClick={() => edit('credentials', m)}>Issue machine key</Button>
        </div>
        <Remote path={'admin/' + path}>
          {(d) => <Sections value={d} render={show} heading="Configuration" />}
        </Remote>
      </>
    )
  if (tab === 'events' || tab === 'audit-logs')
    return (
      <Report
        detail
        path={tab === 'events' ? 'admin/events?machine_id=' + id : 'admin/' + path + '/audit-logs'}
      />
    )
  if (tab === 'support')
    return (
      <Remote path={read}>{(d) => <Sections value={d} render={show} heading="Support" />}</Remote>
    )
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
  const managed = admin && ['planning', 'maintenance', 'documents'].includes(tab)
  return (
    <>
      <div className="tools">
        {fields.map((k) => (
          <label key={k}>
            {{ active_only: 'Active only', type: 'Report', record_type: 'Status' }[k] || pretty(k)}
            {choices[k] ? (
              <select onChange={(e) => set({ ...options, [k]: e.target.value })}>
                {tab !== 'exports' && (
                  <option value="">
                    {['record_type', 'meter_type'].includes(k) ? 'All' : 'Default'}
                  </option>
                )}
                {choices[k].map((v) => (
                  <option key={v} value={v}>
                    {pretty(v)}
                  </option>
                ))}
              </select>
            ) : (
              <input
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
      {managed ? (
        <section className="card live">
          <Records
            machineId={id}
            type={tab}
            path={tab === 'documents' ? 'admin/documents?machine_id=' + id : read}
          />
        </section>
      ) : (
        tab !== 'exports' && <Report detail key={read} path={read} />
      )}
    </>
  )
}
function Creation({ type, back }) {
  const [params] = useSearchParams()
  const item = {
    machine_id: params.get('machine_id'),
    tenant_id: params.get('tenant_id') || params.get('customer'),
    model_id: params.get('model_id'),
  }
  return <Editor panel={{ type, item }} back={back} />
}
function Access({ item, profile }) {
  const { machines, admin } = useApp()
  const grants = profile.permissions || profile.user?.permissions || profile.data?.permissions
  if (!Array.isArray(grants)) return <p role="alert">Unable to load current permissions.</p>
  const ids = new Set(
    machines.filter((m) => !admin || m.customer === item.tenant_id).map((m) => m.id),
  )
  for (const grant of grants) ids.add(grant.machine_id)
  return (
    <>
      <input type="hidden" name="loaded" value="yes" />
      <b>{item.name}</b>
      {[...ids].map((id) => (
        <fieldset key={id}>
          <legend>{machines.find((m) => m.id === id)?.code || id}</legend>
          {modules.map((k) => (
            <label className="grant" key={k}>
              <input
                type="checkbox"
                name={'grant:' + id}
                value={k}
                defaultChecked={grants.some(
                  (g) => g.machine_id === id && g.allowed_modules?.includes(k),
                )}
              />
              {pretty(k)}
            </label>
          ))}
        </fieldset>
      ))}
      <small>Saving replaces all machine permissions for this user.</small>
    </>
  )
}
function FormFields({ type, x, editing }) {
  const { admin, machines, customers, models } = useApp()
  const [owner, choose] = useState(x.tenant_id || x.customer || '')
  const [record, change] = useState(x.record_type || 'DUE')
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
            placeholder: 'operator1',
          }
        : {}),
    }
    return (
      <label key={k}>
        {title}
        {Array.isArray(kind) ? (
          <select {...props}>
            {!required && <option value="">None</option>}
            {kind.map((o) => (
              <option key={o.id || o} value={o.id || o}>
                {o.code || o.name || pretty(o)}
              </option>
            ))}
          </select>
        ) : kind === 'textarea' ? (
          <textarea {...props} rows={5} />
        ) : (
          <input
            {...props}
            type={kind}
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
      {pretty(k)}
    </label>
  )
  const machine = () => field('machine_id', machines, true, 'Machine')
  const attachment = (pdf = false) => (
    <label>
      {pdf ? 'PDF attachment' : 'Machine photo'}
      <input
        name="file"
        type="file"
        accept={pdf ? 'application/pdf' : 'image/png,image/jpeg'}
        required={!pdf}
      />
    </label>
  )
  switch (type) {
    case 'password':
      return (
        <>
          {field('current_password', 'password', true)}
          {field('new_password', 'password', true)}
        </>
      )
    case 'customers':
      return (
        <>
          <h3>Company details</h3>
          {field('company_name', 'text', true)}
          {field('contact_name', 'text', true)}
          {field('contact_email', 'email', false, 'Company email (optional)')}
          {editing ? (
            <>
              {field('contact_phone', 'tel')}
              {toggle('is_active')}
            </>
          ) : (
            <>
              <h3>Client Admin</h3>
              {field('admin_name', 'text', true, 'Full name')}
              {field('username', 'text', true)}
              <PasswordChoice />
            </>
          )}
        </>
      )
    case 'machines':
      return !admin ? (
        field('nickname', 'text', true)
      ) : (
        <>
          <label>
            Customer
            <select
              required
              name="tenant_id"
              value={owner}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Select customer</option>
              <Options items={customers} />
            </select>
          </label>
          {editing && owner !== x.customer && (
            <label className="grant">
              <input type="checkbox" required />
              Transfer ownership, disable sync and revoke previous access
            </label>
          )}
          {field('serial_number', 'text', true)}
          <label>
            Model
            <input list="models" name="model" required defaultValue={x.modelName} />
            <datalist id="models">
              {models.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.series}
                </option>
              ))}
            </datalist>
          </label>
          {field(
            'fuel_type',
            [...new Set(['DIESEL', 'GAS_LPG', 'ELECTRICITY', x.fuel_type].filter(Boolean))],
            true,
            'Fuel type',
            x.fuel_type || 'DIESEL',
          )}
          {(!editing || owner === x.customer) && toggle('sync_enabled')}
          {editing && (
            <>
              {field('nickname')}
              {field('stale_threshold_seconds', 'number', false, 'Offline threshold (seconds)')}
              {field(
                'commissioning_date',
                'date',
                false,
                'Commissioning date',
                x.commissioning_date?.slice(0, 10),
              )}
              <details>
                <summary>
                  Integration settings <ChevronDown />
                </summary>
                {[
                  'corvina_connection_id',
                  'corvina_device_id',
                  'corvina_org_id',
                  'corvina_profile_name',
                  'image_url',
                  'status',
                ].map((k) => field(k))}
                {field(
                  'plc_details',
                  'textarea',
                  false,
                  'PLC details (JSON)',
                  x.plc_details ? JSON.stringify(x.plc_details) : '',
                )}
              </details>
            </>
          )}
        </>
      )
    case 'users':
      return (
        <>
          {field('name', 'text', true)}
          {editing ? (
            <>
              {field('phone', 'tel')}
              {toggle('is_active')}
            </>
          ) : (
            <>
              {field('username', 'text', true)}
              {field(
                'role',
                admin ? ['CLIENT_USER', 'CLIENT_ADMIN'] : ['CLIENT_USER'],
                true,
                'Role',
                'CLIENT_USER',
              )}
              <PasswordChoice />
            </>
          )}
        </>
      )
    case 'permissions':
      return <Remote path={'client/users/' + x.id}>{(r) => <Access item={x} profile={r} />}</Remote>
    case 'planning':
      return (
        <>
          {field('plan_date', 'date', true)}
          {field('planned_recipe_name', 'text', true)}
          {field('planned_quantity', 'number', true)}
        </>
      )
    case 'maintenance': {
      const k = record === 'DUE' ? 'due_at' : 'completed_at',
        date = x[k] ? new Date(x[k]) : null
      return (
        <>
          {field('title', 'text', true)}
          <label>
            Status
            <select name="record_type" value={record} onChange={(e) => change(e.target.value)}>
              <option value="DUE">Due</option>
              <option value="COMPLETED_EVENT">Completed</option>
            </select>
          </label>
          {field(
            k,
            'datetime-local',
            true,
            pretty(k),
            date
              ? new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
              : '',
          )}
        </>
      )
    }
    case 'documents':
      return (
        <>
          {machine()}
          {field(
            'doc_type',
            [...new Set(['MANUAL', 'FAQ', 'TROUBLESHOOTING', x.doc_type].filter(Boolean))],
            true,
            'Document type',
            x.doc_type || 'MANUAL',
          )}
          {field('title', 'text', true)}
          {field('content', 'textarea')}
          {field(
            'steps',
            'textarea',
            false,
            'Steps (one per line)',
            Array.isArray(x.steps) ? x.steps.join('\n') : x.steps,
          )}
          {attachment(true)}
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
          {field('cluster_base_url', 'url', true)}
          {field('api_key', 'password', true, 'API key')}
        </>
      )
    case 'mappings':
      return (
        <>
          {field('model_id', models, true, 'Model')}
          {field('raw_tag_key', 'text', true)}
          {field('canonical_field', 'text', true)}
        </>
      )
    case 'photo':
      return attachment()
    case 'credentials':
      return <p>Issue a new API key for {x.code}? The key is shown only once.</p>
    case 'sync':
      return <p>Request current data for {x.code}?</p>
  }
}
async function saveRecord(type, x, remove, form, admin) {
  const editing = !!x.id || ['contact', 'password'].includes(type)
  let method = remove ? 'DELETE' : editing ? 'PATCH' : 'POST'
  let path = routes[type],
    data = Object.fromEntries(new FormData(form))
  const file = data.file
  delete data.file
  for (const input of form.querySelectorAll('input[type=checkbox][name]'))
    data[input.name] = input.checked
  for (const input of form.querySelectorAll('input[type=number]'))
    data[input.name] = input.value === '' ? null : Number(input.value)
  if (['maintenance', 'planning'].includes(type)) {
    if (!x.machine_id) throw Error('Select a machine before saving.')
    path = 'admin/machines/' + x.machine_id + '/' + type
    if (editing) data.record_id = x.id
    for (const k of ['due_at', 'completed_at'])
      if (data[k]) data[k] = new Date(data[k]).toISOString()
  } else if (['photo', 'credentials', 'sync'].includes(type)) {
    path = 'admin/machines/' + x.id + '/' + (type === 'sync' ? 'sync-now' : type)
    method = 'POST'
    data = type === 'photo' ? { content_type: file.type } : undefined
  } else if (type === 'permissions') {
    if (!data.loaded) throw Error('Wait for current permissions to load.')
    const grouped = {}
    for (const input of form.querySelectorAll('input:checked'))
      (grouped[input.name.slice(6)] ??= []).push(input.value)
    return api(
      'client/users/' + x.id + '/permissions',
      {
        permissions: Object.entries(grouped).map(([machine_id, allowed_modules]) => ({
          machine_id,
          allowed_modules,
        })),
      },
      'PUT',
    )
  } else {
    if (x.id && type !== 'contact') path += '/' + x.id
    if (remove) return api(path, undefined, 'DELETE')
    if (type === 'contact') {
      method = 'PUT'
      for (const k in data) if (!data[k]) data[k] = null
    }
    if (type === 'password') method = 'POST'
    if (type === 'customers' && !editing) {
      data = buyerPayload(data)
    }
    if (type === 'users' && !editing) data.username = data.username.trim()
    if (type === 'users' && !editing && admin) {
      if (!x.tenant_id) throw Error('Open a customer to add a user.')
      data.tenant_id = x.tenant_id
    }
    if (type === 'connections' && !editing) data.auth_type = 'API_KEY'
    if (type === 'machines' && !admin) path = 'client/machines/' + x.id + '/nickname'
    if (type === 'documents') {
      if (editing) method = 'PUT'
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
        if (String(before ?? '') === String(data[k] ?? '')) delete data[k]
        else if (data[k] === '') data[k] = null
      }
      if (data.plc_details) data.plc_details = JSON.parse(data.plc_details)
      if (!Object.keys(data).length) throw Error('No changes to save.')
    }
  }
  if (file?.size) data.file_base64 = (await upload(file)).split(',')[1]
  return api(path, data, method)
}
function Editor({ panel, back }) {
  const { open, load, tell, admin } = useApp(),
    navigate = useNavigate()
  const { type, item: x, remove } = panel
  const [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [result, display] = useState(null)
  const page = !!back
  const title =
    {
      password: 'Change password',
      permissions: 'Machine access',
      credentials: 'Issue machine key',
      sync: 'Sync now',
      photo: 'Upload photo',
    }[type] || (remove ? 'Delete ' : page ? 'Add ' : 'Edit ') + labels[type]
  function close() {
    if (!busy) {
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
      const response = await saveRecord(type, x, remove, e.currentTarget, admin)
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
      open(null)
      const buyer = response?.tenant?.id || response?.data?.tenant?.id
      if (page)
        navigate(type === 'customers' && buyer ? '/customers/' + buyer : back, { replace: true })
      tell(remove ? 'Deleted' : 'Saved')
      try {
        await load()
      } catch {
        tell('Saved. Reload to refresh your data.')
      }
    } catch (err) {
      fail(err.message)
    } finally {
      wait(false)
    }
  }
  const buttons = (
    <>
      <Button onClick={close} disabled={busy}>
        Cancel
      </Button>
      <Button type="submit" form="live-form" primary={!remove} danger={remove} disabled={busy}>
        {busy
          ? 'Saving…'
          : remove
            ? 'Delete'
            : page
              ? 'Create ' + labels[type]
              : ['credentials', 'sync'].includes(type)
                ? title
                : 'Save changes'}
      </Button>
    </>
  )
  const form = (
    <form id="live-form" className="editor" onSubmit={submit}>
      <div className="fields">
        {remove ? (
          <p>
            Delete {x.title || x.name || x.planned_recipe_name || x.raw_tag_key || labels[type]}?
          </p>
        ) : (
          <FormFields type={type} x={x} editing={!page} />
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {!page && <footer>{buttons}</footer>}
    </form>
  )
  return page ? (
    <section className="create">
      <Head title={title}>{buttons}</Head>
      {form}
    </section>
  ) : (
    <Drawer title={title} close={close}>
      {result ? (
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
  <BrowserRouter>
    <App />
  </BrowserRouter>,
)
