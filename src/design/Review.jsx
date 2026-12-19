import * as Menu from '@radix-ui/react-dropdown-menu'
import {Select} from '../ui/Pickers'
import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist'
import {
  PanelLeft,
  Users,
  Factory,
  LayoutDashboard,
  BookOpen,
  Activity,
  Settings2,
  FileText,
  Cable,
  Search,
  ChevronsUpDown,
  Plus,
  ChevronDown,
  ChevronRight,
  X,
  ArrowDown,
  ArrowUp,
  Ellipsis,
  Check,
  Menu,
  Pencil,
  ListFilter,
  SlidersHorizontal,
  TriangleAlert,
  RotateCcw,
  UserRound,
  ArrowUpRight,
} from 'lucide-react'
import './review.css'

const variants = { A: 'Precision', B: 'Industrial', C: 'Minimal' }
const groups = [
  [
    'Monitoring',
    ['Fleet overview', LayoutDashboard, 'fleet'],
    ['Machines', Factory, 'machines'],
    ['Events', Activity, 'events'],
  ],
  [
    'Management',
    ['Customers', Users, 'customers'],
    ['Catalogue', BookOpen, 'catalogue'],
  ],
  [
    'Resources',
    ['Documents', FileText, 'documents'],
    ['Connections', Cable, 'connections'],
    ['Tag mappings', Settings2, 'mappings'],
  ],
]
const samples = [
  ['Apex Polymers', 'Pune', 'Anita Shah', 6, 1],
  ['Aruna Plastics', 'Mumbai', 'Dev Patel', 3, 0],
  ['Coastal Tanks', 'Kochi', 'Maya Nair', 8, 2],
  ['Deccan Moulders', 'Hyderabad', 'Ishaan Rao', 2, 0],
  ['Eastern Polytech', 'Kolkata', 'Riya Sen', 0, 0, false],
  ['Everflow Industries', 'Nashik', 'Karan Joshi', 5, 0],
  ['Kaveri Rotomoulding', 'Chennai', 'Vani Kumar', 4, 0],
  ['Northstar Plastics', 'Delhi', 'Arjun Gupta', 7, 1],
  ['Orbit Containers', 'Ahmedabad', 'Nina Desai', 1, 0],
  ['Sahyadri Polymers', 'Aurangabad', 'Neha Kale', 0, 0, false],
].map(([name, city, contact, count, faults, active = true], id) => ({
  name,
  city,
  contact,
  count,
  faults,
  active,
  id,
  email:
    contact.split(' ')[0].toLowerCase() +
    '@' +
    name.split(' ')[0].toLowerCase() +
    '.example',
}))
const initials = (name) =>
  name
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
function Icon({ icon: I, label, ...rest }) {
  return (
    <button
      type="button"
      className="icon"
      aria-label={label}
      title={label}
      {...rest}
    >
      <I />
    </button>
  )
}
function Overlay({ title, close, children, center = false }) {
  const ref = useRef()
  useEffect(() => {
    const node = ref.current
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      className={center ? 'center' : ''}
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current && !ref.current.matches(':hover')) close()
      }}
    >
      <header>
        <h2>{title}</h2>
        <Icon icon={X} label="Close" onClick={close} />
      </header>
      {children}
    </dialog>
  )
}
function MenuButton({ label, children, options, align = 'right' }) {
return <div className="dropdown"><Menu.Root modal={false}><Menu.Trigger className="trigger" aria-label={label}>{children}</Menu.Trigger>
<Menu.Portal><Menu.Content align={align==='right'?'end':'start'} className="sc-popup" sideOffset={4} collisionPadding={8}>
{options.map(([text,action,selected])=><Menu.Item key={text} className="sc-item" onSelect={()=>action()}>{text}{selected && <Check/>}</Menu.Item>)}
</Menu.Content></Menu.Portal></Menu.Root></div>
}
function Sidebar({ compact, toggle, mobile, close, search }) {
  return (
    <aside aria-label="Workspace">
      <div className="brand">
        <i />
        <b>Vinodrai</b>
        <Icon
          icon={mobile ? X : PanelLeft}
          label={
            mobile
              ? 'Close menu'
              : compact
                ? 'Expand sidebar'
                : 'Collapse sidebar'
          }
          onClick={mobile ? close : toggle}
        />
      </div>
      <button className="find" title="Search workspace" onClick={search}>
        <Search />
        <span>Search</span>
        <kbd>{navigator.platform.includes('Mac') ? '⌘ K' : 'Ctrl K'}</kbd>
      </button>
      <nav>
        {groups.map(([name, ...links]) => (
          <section key={name}>
            <h3>{name}</h3>
            {links.map(([label, I, path]) => (
              <a
                key={path}
                href={'/' + path}
                title={
                  path === 'customers'
                    ? label
                    : label + ' · open live app in new tab'
                }
                aria-current={path === 'customers' ? 'page' : undefined}
                target="_blank"
                rel="noopener"
                onClick={(e) => {
                  if (path === 'customers') {
                    e.preventDefault()
                    close()
                  }
                }}
              >
                <I />
                <span>{label}</span>
              </a>
            ))}
          </section>
        ))}
      </nav>
      <MenuButton
        label="Account menu"
        align="up"
        options={[
          [
            'My account ↗',
            () => window.open('/account', '_blank', 'noopener'),
          ],
          [
            'Contact us ↗',
            () => window.open('/contact', '_blank', 'noopener'),
          ],
        ]}
      >
        <span className="avatar">VA</span>
        <span>
          Vinodrai Admin<small>Super admin</small>
        </span>
        <ChevronsUpDown />
      </MenuButton>
    </aside>
  )
}
function Detail({ item, edit }) {
  return (
    <div className="details">
      <div className="identity">
        <span className="avatar">{initials(item.name)}</span>
        <div>
          <h2>{item.name}</h2>
          {item.city}
        </div>
      </div>
      <dl>
        {[
          ['Account', item.active ? 'Active' : 'Inactive'],
          ['Primary contact', item.contact],
          ['Email', item.email],
          ['Assigned machines', item.count],
          ['Active breakdowns', item.faults],
        ].map(([k, v]) => (
          <React.Fragment key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </React.Fragment>
        ))}
      </dl>
      <button className="secondary" onClick={edit}>
        <Pencil />
        Edit customer
      </button>
    </div>
  )
}
function Editor({ item, save, close }) {
  const [draft, set] = useState(
    item || {
      name: '',
      contact: '',
      email: '',
      city: '',
      active: true,
      count: 0,
      faults: 0,
    },
  )
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        save(draft)
      }}
    >
      <div className="fields">
        <p>Changes apply only to this preview.</p>
        {Object.entries({
          name: 'Company name',
          city: 'City',
          contact: 'Primary contact',
          email: 'Contact email',
        }).map(([key, label]) => (
          <label key={key}>
            {label}
            <input
              type={key === 'email' ? 'email' : 'text'}
              required
              pattern={key === 'email' ? undefined : '.*\\S.*'}
              value={draft[key]}
              onChange={(e) => set({ ...draft, [key]: e.target.value })}
            />
          </label>
        ))}
        <label>
          Account status
          <Select
            value={String(draft.active)}
            onChange={(e) =>
              set({ ...draft, active: e.target.value === 'true' })
            }
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </Select>
        </label>
      </div>
      <footer>
        <button type="button" className="secondary" onClick={close}>
          Cancel
        </button>
        <button className="primary">
          {item ? 'Save changes' : 'Add customer'}
        </button>
      </footer>
    </form>
  )
}
function Review() {
  const [v, variant] = useState(
    Object.hasOwn(variants, location.hash.slice(1))
      ? location.hash.slice(1)
      : 'B',
  )
  const [data, setData] = useState(samples),
    [compact, collapse] = useState(v === 'C'),
    [mobile, showNav] = useState(false)
  const [q, query] = useState(''),
    [filter, filterBy] = useState('All'),
    [reverse, sort] = useState(false)
  const [panel, setPanel] = useState(null),
    [current, select] = useState(0),
    [global, search] = useState('')
  const [columns, setColumns] = useState([
    'Contact',
    'Machines',
    'Breakdowns',
    'Account',
  ])
  const filters = {
    All: data,
    Active: data.filter((x) => x.active),
    Inactive: data.filter((x) => !x.active),
    'With breakdowns': data.filter((x) => x.faults),
  }
  const matches = (r, s) =>
    [r.name, r.city, r.contact, r.email]
      .join(' ')
      .toLowerCase()
      .includes(s.trim().toLowerCase())
  const rows = filters[filter]
    .filter((r) => matches(r, q))
    .sort((a, b) => a.name.localeCompare(b.name) * (reverse ? -1 : 1))
  const selected = panel
    ? data.find((r) => r.id === current)
    : rows.find((r) => r.id === current) || rows[0]
  const close = () => setPanel(null)
  const openSearch = () => {
    showNav(false)
    search('')
    setPanel('search')
  }
  const inspect = (id, force = false) => {
    select(id)
    setPanel(
      v === 'C' && !force && matchMedia('(min-width:1200px)').matches
        ? null
        : 'view',
    )
  }
  const edit = (id) => {
    select(id)
    setPanel('edit')
  }
  const clear = () => {
    query('')
    filterBy('All')
  }
  useEffect(() => {
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !panel) {
        e.preventDefault()
        openSearch()
      }
      if (e.key === 'Escape') showNav(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [panel])
  const pills = (
    <div className="tabs">
      {['All', 'Active', 'Inactive'].map((f) => (
        <button key={f} aria-pressed={filter === f} onClick={() => filterBy(f)}>
          {f}
          <small>{filters[f].length}</small>
        </button>
      ))}
    </div>
  )
  return (
    <div
      className={
        'review ' + v + (compact ? ' compact' : '') + (mobile ? ' mobile' : '')
      }
    >
      <div className="reviewbar">
        <strong>Design review</strong>
        <div>
          {Object.entries(variants).map(([key, name]) => (
            <button
              key={key}
              aria-pressed={v === key}
              onClick={() => {
                variant(key)
                collapse(key === 'C')
                history.replaceState(null, '', '#' + key)
              }}
            >
              {key}
              <span>{name}</span>
            </button>
          ))}
        </div>
        <span>
          Sample data
          <Icon
            icon={RotateCcw}
            label="Reset preview"
            onClick={() => {
              setData(samples)
              clear()
              select(0)
              sort(false)
              setColumns(['Contact', 'Machines', 'Breakdowns', 'Account'])
            }}
          />
        </span>
      </div>
      {mobile && (
        <button
          className="scrim"
          aria-label="Dismiss navigation"
          onClick={() => showNav(false)}
        />
      )}
      <Sidebar
        compact={compact}
        toggle={() => collapse(!compact)}
        mobile={mobile}
        close={() => showNav(false)}
        search={openSearch}
      />
      <main inert={mobile || undefined}>
        <div className="top">
          <div className="phone">
            <Icon
              icon={Menu}
              label="Navigation"
              onClick={() => showNav(true)}
            />
          </div>
          <Users />
          Management <ChevronRight />
          <b>Customers</b>
          <button
            className="live"
            onClick={() => window.open('/customers', '_blank', 'noopener')}
          >
            Live app
            <ArrowUpRight />
          </button>
        </div>
        <article>
          <header className="title">
            <h1>Customers</h1>
            <button className="primary" onClick={() => setPanel('add')}>
              <Plus />
              Add customer
            </button>
          </header>
          {v === 'B' && filters['With breakdowns'].length > 0 && (
            <div className="attention">
              <TriangleAlert />
              <span>
                <b>
                  {data.reduce((n, r) => n + r.faults, 0)} active breakdowns
                </b>{' '}
                across {filters['With breakdowns'].length} customers
              </span>
              <button
                onClick={() => {
                  query('')
                  filterBy(
                    filter === 'With breakdowns' ? 'All' : 'With breakdowns',
                  )
                }}
              >
                {filter === 'With breakdowns'
                  ? 'Show all customers'
                  : 'View affected customers'}
                <ChevronRight />
              </button>
            </div>
          )}
          <div className="split">
            <div className="directory">
              <div className="tools">
                {v !== 'C' && pills}
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    aria-label="Search customers"
                    placeholder="Search customers"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                </label>
                <MenuButton
                  label="Filter customers"
                  options={Object.keys(filters).map((k) => [
                    k,
                    () => filterBy(k),
                    filter === k,
                  ])}
                >
                  <ListFilter />
                  <span>
                    {filter === 'With breakdowns' || v === 'C'
                      ? filter
                      : 'Filter'}
                  </span>
                  <ChevronDown />
                </MenuButton>
                <div className="cols">
                  <MenuButton
                    label="Show columns"
                    options={[
                      'Contact',
                      'Machines',
                      'Breakdowns',
                      'Account',
                    ].map((k) => [
                      k,
                      () =>
                        setColumns(
                          columns.includes(k)
                            ? columns.filter((c) => c !== k)
                            : [...columns, k],
                        ),
                      columns.includes(k),
                    ])}
                  >
                    <SlidersHorizontal />
                  </MenuButton>
                </div>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>
                      <button onClick={() => sort(!reverse)}>
                        Customer{reverse ? <ArrowDown /> : <ArrowUp />}
                      </button>
                    </th>
                    {['Contact', 'Machines', 'Breakdowns', 'Account'].map(
                      (k) =>
                        columns.includes(k) && (
                          <th className={k} key={k}>
                            {k}
                          </th>
                        ),
                    )}
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className={r.id === selected?.id ? 'selected' : ''}
                    >
                      <td>
                        <button className="name" onClick={() => inspect(r.id)}>
                          {v === 'A' && (
                            <span className={'avatar tone' + (r.id % 4)}>
                              {initials(r.name)}
                            </span>
                          )}
                          <span>
                            {r.name}
                            <small>{r.city}</small>
                          </span>
                        </button>
                      </td>
                      {columns.includes('Contact') && (
                        <td className="Contact">
                          {r.contact}
                          <small>{r.email}</small>
                        </td>
                      )}
                      {columns.includes('Machines') && (
                        <td className="Machines">{r.count}</td>
                      )}
                      {columns.includes('Breakdowns') && (
                        <td className="Breakdowns">
                          {r.faults ? (
                            <button
                              className="fault"
                              onClick={() => inspect(r.id, true)}
                            >
                              <TriangleAlert />
                              {r.faults} active
                            </button>
                          ) : (
                            <span className="none">—</span>
                          )}
                        </td>
                      )}
                      {columns.includes('Account') && (
                        <td className="Account">
                          <span
                            className={'status ' + (r.active ? 'active' : '')}
                          >
                            {r.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      )}
                      <td>
                        <MenuButton
                          label={'Actions for ' + r.name}
                          options={[
                            ['View details', () => inspect(r.id, true)],
                            ['Edit customer', () => edit(r.id)],
                          ]}
                        >
                          <Ellipsis />
                        </MenuButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && (
                <div className="empty">
                  No matching customers
                  <button className="secondary" onClick={clear}>
                    Clear filters
                  </button>
                </div>
              )}
              <footer>
                {rows.length} of {data.length} customers
              </footer>
            </div>
            {v === 'C' && selected && (
              <section className="inspector">
                <h3>Customer details</h3>
                <Detail item={selected} edit={() => edit(selected.id)} />
              </section>
            )}
          </div>
        </article>
      </main>
      {panel && (
        <Overlay
          key={panel}
          title={
            {
              view: 'Customer details',
              edit: 'Edit customer',
              add: 'Add customer',
              search: 'Find a customer',
            }[panel]
          }
          close={close}
          center={panel === 'search'}
        >
          {panel === 'view' ? (
            <Detail item={selected} edit={() => edit(selected.id)} />
          ) : panel === 'search' ? (
            <div className="finder">
              <input
                autoFocus
                aria-label="Find a customer"
                placeholder="Company, city or contact"
                value={global}
                onChange={(e) => search(e.target.value)}
              />
              {data
                .filter((r) => matches(r, global))
                .map((r) => (
                  <button key={r.id} onClick={() => inspect(r.id, true)}>
                    {r.name}
                    <small>{r.city}</small>
                  </button>
                ))}
              {!data.some((r) => matches(r, global)) && (
                <p>No matching customers</p>
              )}
            </div>
          ) : (
            <Editor
              item={panel === 'edit' ? selected : null}
              close={close}
              save={(draft) => {
                const id = draft.id ?? data.length
                setData(
                  panel === 'add'
                    ? [...data, { ...draft, id }]
                    : data.map((r) => (r.id === id ? draft : r)),
                )
                clear()
                select(id)
                setPanel('view')
              }}
            />
          )}
        </Overlay>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<Review />)
