import React, { useEffect, useRef } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Settings,
  Wrench,
  Radio,
  Users,
  Factory,
  LayoutDashboard,
  TriangleAlert,
  Activity,
  Layers,
  BookOpen,
  Headphones,
  Cable,
  ArrowDownUp,
  UserRound,
  X,
  PanelLeftOpen,
  PanelLeftClose,
  Search,
  ChevronsUpDown,
  Sun,
  Moon,
  LogOut,
  Menu,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react'
import { api, clear } from '../api'
import { scopeLabel, summaryFaults, words } from './format'
import { ActionMenu, IconBtn } from './Controls'
const primary = [
  ['fleet', 'Overview', LayoutDashboard],
  ['customers', 'Customers', Users, 'Operations'],
  ['machines', 'Machines', Factory],
  ['monitor', 'Fleet Monitor', Activity],
  ['breakdowns', 'Breakdowns', TriangleAlert, 'Service'],
  ['maintenance', 'Maintenance', Wrench],
  ['catalogue', 'Machine Models', Layers, 'Resources'],
  ['documents', 'Knowledge Base', BookOpen],
]
const settings = ['settings', 'Settings', Settings]
export const setupLinks = [
  ['connections', 'Connections', Cable],
  ['mappings', 'Tag mappings', ArrowDownUp],
  ['contact', 'Support contact', Headphones],
]
export const sections = [
  ...primary,
  settings,
  ...setupLinks,
  ['events', 'Events', Radio],
  ['account', 'Account', UserRound],
]
export function Brand() {
  return (
    <span className="wordmark">
      <span className="symbol" aria-hidden="true" />
      <span>Vinodrai</span>
    </span>
  )
}
export function PhoneNav({ admin, section, openMenu }) {
  const links = admin ? ['fleet', 'customers', 'machines'] : ['machines', 'account']
  return (
    <div role="navigation" aria-label="Quick access" className="phone-nav">
      {links.map((key) => {
        const [, name, Icon] = sections.find(([id]) => id === key)
        return (
          <NavLink key={key} to={'/' + key}>
            <Icon />
            {name}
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

export function Sidebar({ section, menu, expand, compact, collapse, db, edit, theme, dark }) {
  const navigate = useNavigate()
  const visibleMachines = db.machines.filter((m) => !m.status || m.status === 'ACTIVE')
  const counts = {
    breakdowns: summaryFaults(visibleMachines),
    maintenance: visibleMachines.every((m) => m.overdue_maintenance_count != null)
      ? visibleMachines.reduce((n, m) => n + m.overdue_maintenance_count, 0)
      : 0,
  }
  const current = setupLinks.some(([key]) => section === key)
    ? 'settings'
    : section === 'events'
      ? 'monitor'
      : section
  const name = db.user.name || db.user.username || db.user.email || 'Account'
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
  function navItem([key, title, Icon, group]) {
    const count = counts[key]
    return (
      <React.Fragment key={key}>
        {db.admin && group && <h4>{group}</h4>}
        <Link
          className={'rail-link' + (current === key ? ' active' : '')}
          aria-current={current === key ? 'page' : undefined}
          aria-label={title}
          title={count ? title + ' (' + count + ')' : title}
          to={'/' + key}
          onClick={() => expand(false)}
        >
          <Icon />
          <span>{title}</span>
          {count > 0 && <b className="nav-count">{count}</b>}
        </Link>
      </React.Fragment>
    )
  }
  const rail = useRef()
  useEffect(() => {
    if (!menu) return
    const previous = document.activeElement
    rail.current.querySelector('.dismiss-menu')?.focus()
    return () => previous?.focus()
  }, [menu])
  return (
    <>
      {' '}
      {menu && <button className="scrim" aria-label="Close menu" onClick={() => expand(false)} />}
      <aside ref={rail} className="workspace-rail">
        <div className="rail-header">
          <Link
            to={db.admin ? '/fleet' : '/machines'}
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
          <kbd>{navigator.platform.includes('Mac') ? 'âŒ˜ K' : 'Ctrl K'}</kbd>
        </button>
        <nav aria-label="Workspace">
          {primary.filter(([key]) => db.admin || key === 'machines').map(navItem)}
        </nav>
        {db.admin && navItem(settings)}
        <div className="profile">
          <ActionMenu
            label="Account menu"
            trigger={
              <>
                <span className="avatar">{initials}</span>
                <span className="profile-text">
                  <b>{name}</b>
                  <small>{scopeLabel(db.user.role)}</small>
                </span>
                <ChevronsUpDown />
              </>
            }
            items={[
              ...(import.meta.env.DEV && db.admin
                ? [
                    [
                      'Component library',
                      Layers,
                      () => {
                        expand(false)
                        navigate('/design-system')
                      },
                    ],
                  ]
                : []),
              [
                'My account',
                UserRound,
                () => {
                  expand(false)
                  navigate('/account')
                },
              ],
              [dark ? 'Light mode' : 'Dark mode', dark ? Sun : Moon, () => theme(!dark)],
              [
                'Sign out',
                LogOut,
                async () => {
                  try {
                    await api('auth/logout', undefined, 'POST')
                  } catch {
                  } finally {
                    clear()
                  }
                },
                true,
              ],
            ]}
          />
        </div>
      </aside>
    </>
  )
}
export function Topbar({ db, section, back, pathname, expand, slot, edit, dark, theme }) {
  return (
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
      <div className="context-line">
        {pathname.split('/')[2] ? (
          <Link to={sections.some(([k]) => k === section) ? '/' + section : back}>
            {sections.find(([k]) => k === section)?.[1] || words(section)}
          </Link>
        ) : section === 'events' ? (
          <Link to="/monitor">Fleet Monitor</Link>
        ) : setupLinks.some(([key]) => key === section) ? (
          <Link to="/settings">Settings</Link>
        ) : (
          <span>{db.admin ? 'Administration' : 'Workspace'}</span>
        )}
        <ChevronRight />
      </div>
      <div ref={slot} className="heading-slot" />
      <span className="workspace-time">
        Local time · {Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ')}
      </span>
      <IconBtn
        label={dark ? 'Light mode' : 'Dark mode'}
        icon={dark ? Sun : Moon}
        onClick={() => theme(!dark)}
      />
    </header>
  )
}
