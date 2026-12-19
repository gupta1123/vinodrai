import React, { useState, useContext } from 'react'
import { Link } from 'react-router-dom'
import { Button } from './Controls'
import { PickerChange, Select } from './Pickers'
import { finishSetup } from '../api'
import './accounts.css'

export const permissions = {
  PRODUCTION: 'Production',
  RECIPES: 'Recipes',
  PLANNING: 'Planning',
  MAINTENANCE: 'Maintenance',
  ENERGY: 'Energy',
  BREAKDOWNS: 'Breakdowns',
  MANUALS: 'Manuals',
  REPORTS_EXPORT: 'Report exports',
}
const templates = {
  'Plant manager': Object.keys(permissions),
  Operator: ['PRODUCTION', 'RECIPES', 'BREAKDOWNS', 'MANUALS'],
  'Maintenance engineer': ['BREAKDOWNS', 'MAINTENANCE', 'MANUALS'],
  Viewer: ['PRODUCTION', 'MANUALS'],
  Custom: [],
}
export { customerInput, memberInput } from './accountInput'
function LoginChoice({ ready, PasswordChoice, children }) {
  const [later, set] = useState(false)
  return (
    <>
      {ready && (
        <label className="account-check">
          <input type="checkbox" checked={later} onChange={(e) => set(e.target.checked)} />
          Add administrator later
        </label>
      )}
      {later ? (
        <input type="hidden" name="setup" value="later" />
      ) : (
        <>
          {children}
          <PasswordChoice />
        </>
      )}
    </>
  )
}
function field(name, label, x = {}, required = false, type = 'text', extra = {}) {
  return (
    <label key={name}>
      {label}
      {required ? ' *' : ''}
      <input
        type={type}
        name={name}
        defaultValue={x[name] ?? ''}
        required={required}
        maxLength={200}
        {...extra}
      />
    </label>
  )
}
const identity = {
  pattern: '[a-zA-Z][a-zA-Z0-9._\\-]{2,31}',
  title:
    'Use 3–32 characters starting with a letter. Letters, numbers, dots, hyphens and underscores are allowed.',
  autoComplete: 'off',
}
export function CustomerFields({ app, x, editing, PasswordChoice }) {
  const ready = app.accountsReady
  const [name, setName] = useState(x.company_name || ''),
    [contact, setContact] = useState(x.contact_name || ''),
    [phone, setPhone] = useState(x.contact_phone || ''),
    [same, copy] = useState(true)
  const digits = (s) => (s || '').replace(/\D/g, '')
  const similar = app.customers.filter(
    (c) =>
      c.id !== x.id &&
      ((name.trim().length >= 4 && c.name.toLowerCase().includes(name.trim().toLowerCase())) ||
        (digits(phone).length >= 7 && digits(c.phone) === digits(phone))),
  )
  return (
    <div className="account-form">
      <section>
        <h3>Company details</h3>
        {field('company_name', 'Company name', x, true, 'text', {
          onChange: (e) => setName(e.target.value),
        })}
        {similar.slice(0, 3).map((c) => (
          <small key={c.id}>
            Similar customer ·{' '}
            <Link className="text-link" to={'/customers/' + c.id}>
              {c.name} {c.city}
            </Link>
          </small>
        ))}
        {ready && (
          <>
            <div className="pair">
              {field('country', 'Country', x, !editing)}
              {field('region', 'State or province', x)}
            </div>
            <div className="pair">
              {field('city', 'City', x, !editing)}
              {field('postal_code', 'Postal code', x)}
            </div>
          </>
        )}
        {field('contact_email', 'Company email', x, !ready, 'email')}
        {ready && (
          <details open={undefined}>
            <summary>Address and additional details</summary>
            <div className="account-extra">
              {field('address', 'Registered address', x)}
              <div className="pair">
                {field('tax_id', 'Tax ID or GSTIN', x)}
                {field('company_phone', 'Company phone', x, false, 'tel')}
              </div>
              <label>
                Internal notes
                <textarea name="notes" maxLength={4000} defaultValue={x.notes || ''} />
              </label>
            </div>
          </details>
        )}
      </section>
      <section>
        <h3>Primary contact</h3>
        {field('contact_name', 'Full name', x, true, 'text', {
          onChange: (e) => setContact(e.target.value),
        })}
        {field('contact_phone', 'Mobile with country code', x, !editing, 'tel', {
          placeholder: '+91 98765 43210',
          pattern: '[+]?[0-9 ][0-9 ]{5,23}',
          onChange: (e) => setPhone(e.target.value),
        })}
        {ready && (
          <div className="pair">
            {field('designation', 'Designation', x)}
            {field('whatsapp', 'WhatsApp if different', x, false, 'tel')}
          </div>
        )}
      </section>
      {editing ? (
        <section>
          <h3>Customer access</h3>
          <label className="account-check">
            <input type="checkbox" name="is_active" defaultChecked={x.active} />
            Active customer
          </label>
          <small>
            Deactivation blocks everyone in this company. Individual access settings are preserved.
          </small>
        </section>
      ) : (
        <section>
          <h3>Customer administrator</h3>
          <small>Can manage employees and access every machine in this company.</small>
          <LoginChoice ready={ready} PasswordChoice={PasswordChoice} allowLater>
            <label className="account-check">
              <input type="checkbox" checked={same} onChange={(e) => copy(e.target.checked)} />
              Same as primary contact
            </label>
            {same ? (
              <>
                <input type="hidden" name="admin_name" value={contact} />
                <input type="hidden" name="admin_phone" value={phone} />
              </>
            ) : (
              field('admin_name', 'Administrator name', {}, true)
            )}
            {field('username', 'Username', {}, true, 'text', identity)}
          </LoginChoice>
        </section>
      )}
    </div>
  )
}
function checks(selected, change) {
  return (
    <div className="module-options">
      {Object.entries(permissions).map(([k, title]) => (
        <label className="account-check" key={k}>
          <input
            type="checkbox"
            checked={selected.includes(k)}
            onChange={(e) =>
              change(e.target.checked ? [...selected, k] : selected.filter((v) => v !== k))
            }
          />
          {title}
        </label>
      ))}
    </div>
  )
}
export function Grants({ app, x, profile }) {
  const mark = useContext(PickerChange)
  const units = app.machines.filter(
    (m) => (!app.admin || m.customer === x.tenant_id) && (!m.status || m.status === 'ACTIVE'),
  )
  const existing = profile?.permissions || profile?.user?.permissions || profile?.data?.permissions
  const [scope, setScope] = useState(
    (profile?.customer_access || x.customer_access)?.future_modules?.length ? 'all' : 'selected',
  )
  const [template, setTemplate] = useState(
    (profile?.customer_access || x.customer_access)?.template ||
      (existing?.length ? 'Custom' : 'Operator'),
  )
  const shared = existing?.length
    ? Object.keys(permissions).filter((key) =>
        existing.every((g) => g.allowed_modules.includes(key)),
      )
    : null
  const [defaults, setDefaults] = useState(
    (profile?.customer_access || x.customer_access)?.future_modules ||
      shared ||
      templates[template] ||
      [],
  )
  const [map, set] = useState(() =>
    Object.fromEntries((existing || []).map((g) => [g.machine_id, g.allowed_modules])),
  )
  const [q, search] = useState('')
  if (profile && !Array.isArray(existing))
    return <p role="alert">Cannot load current permissions. Reopen this panel.</p>
  const selected = units.filter((m) => map[m.id])
  const grants =
    scope === 'selected'
      ? selected.map((m) => ({ machine_id: m.id, allowed_modules: map[m.id] }))
      : []
  const valid =
    scope === 'all' ? defaults.length > 0 : grants.every((g) => g.allowed_modules.length)
  const update = (id, v) => {
    mark(true)
    set({ ...map, [id]: v })
  }
  function apply(arr) {
    setDefaults(arr)
    set(Object.fromEntries(selected.map((m) => [m.id, arr])))
    mark(true)
  }
  return (
    <section className="account-grants">
      <h3>Machine access</h3>
      <input
        type="hidden"
        name="access"
        value={
          valid
            ? JSON.stringify({
                permissions: grants,
                template: scope === 'none' ? 'Custom' : template,
                future_modules: scope === 'all' ? defaults : null,
              })
            : ''
        }
      />
      <label>
        Access scope
        <Select value={scope} onChange={(e) => setScope(e.target.value)}>
          <option value="selected">Selected machines</option>
          {app.accountsReady && <option value="all">All current and future machines</option>}
          <option value="none">No access yet</option>
        </Select>
      </label>
      {scope !== 'none' && (
        <>
          <label>
            Access preset
            <Select
              value={template}
              onChange={(e) => {
                setTemplate(e.target.value)
                if (e.target.value !== 'Custom') apply(templates[e.target.value])
              }}
            >
              {Object.keys(templates).map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </Select>
          </label>
          <details>
            <summary>Customize modules · {defaults.length} selected</summary>
            <small>
              These modules apply to every selected machine. Changing them replaces individual
              module choices. Every assigned machine includes its overview and readings.
            </small>
            {checks(defaults, (v) => {
              setTemplate('Custom')
              apply(v)
            })}
          </details>
          {scope === 'selected' && (
            <>
              {units.length > 4 && (
                <input
                  placeholder="Search machines or sites"
                  aria-label="Search machines or sites"
                  value={q}
                  onChange={(e) => search(e.target.value)}
                />
              )}
              {units
                .filter((m) =>
                  [m.code, m.nickname, m.modelName, m.installation?.location]
                    .join(' ')
                    .toLowerCase()
                    .includes(q.toLowerCase()),
                )
                .map((m) => (
                  <div className="machine-grant" key={m.id}>
                    <label className="account-check">
                      <input
                        type="checkbox"
                        checked={!!map[m.id]}
                        onChange={(e) => update(m.id, e.target.checked ? defaults : null)}
                      />
                      {[m.code, m.modelName, m.installation?.location].filter(Boolean).join(' · ')}
                    </label>
                    {map[m.id] && (
                      <details>
                        <summary>{map[m.id].length} modules · Customize</summary>
                        {checks(map[m.id], (v) => {
                          setTemplate('Custom')
                          update(m.id, v)
                        })}
                      </details>
                    )}
                  </div>
                ))}
              {!units.length && <small>No active machines for this customer.</small>}
            </>
          )}
        </>
      )}
      <small>
        {!valid
          ? 'Choose at least one module for each machine.'
          : scope === 'all'
            ? 'All machines, including future registrations'
            : scope === 'none' || !selected.length
              ? 'This user will have no machine access.'
              : selected.length + ' of ' + units.length + ' machines selected'}
      </small>
    </section>
  )
}
export function UserFields({ app, x, editing, PasswordChoice }) {
  const [role, setRole] = useState(
    x.role === 'CLIENT_ADMIN' ? 'CLIENT_ADMIN' : app.accountsReady ? 'Operator' : 'CLIENT_USER',
  )
  return (
    <div className="account-form">
      <section>
        <h3>{app.customer(x.tenant_id)?.name || 'User details'}</h3>
        {field('name', 'Full name', x, true)}
        {editing ? (
          <>
            <small>
              {x.username || x.email} ·{' '}
              {x.role === 'CLIENT_ADMIN'
                ? 'Customer admin'
                : x.customer_access?.template || 'Customer user'}
            </small>
            <label className="account-check">
              <input name="is_active" type="checkbox" defaultChecked={x.is_active} />
              Active account
            </label>
          </>
        ) : (
          <>
            {field('username', 'Username', {}, true, 'text', identity)}
            <PasswordChoice />
            <label>
              Role
              <Select value={role} onChange={(e) => setRole(e.target.value)}>
                {app.accountsReady ? (
                  ['Operator', 'Maintenance engineer', 'Viewer', 'Plant manager'].map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))
                ) : (
                  <option value="CLIENT_USER">Customer user</option>
                )}
                {app.admin && <option value="CLIENT_ADMIN">Customer admin</option>}
              </Select>
            </label>
            <input
              type="hidden"
              name="role"
              value={role === 'CLIENT_ADMIN' ? role : 'CLIENT_USER'}
            />
            {app.accountsReady && role !== 'CLIENT_ADMIN' && (
              <input type="hidden" name="template" value={role} />
            )}
            <small>
              {role === 'CLIENT_ADMIN'
                ? 'Can manage users and access all company machines.'
                : 'Assign machines after creating this user.'}
            </small>
          </>
        )}
      </section>
    </div>
  )
}
export function Setup() {
  const [token] = useState(() => location.hash.slice(1))
  const [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [done, complete] = useState(false)
  React.useEffect(() => {
    history.replaceState(null, '', location.pathname)
  }, [])
  return (
    <div className="setup-shell">
      <form
        className="card account-form"
        onSubmit={async (e) => {
          e.preventDefault()
          const f = new FormData(e.currentTarget)
          if (f.get('password') !== f.get('confirm')) return fail('Passwords must match.')
          wait(true)
          try {
            await finishSetup(token, f.get('password'))
            complete(true)
          } catch (err) {
            fail(err.message)
          } finally {
            wait(false)
          }
        }}
      >
        <h2>{done ? 'Password saved' : 'Set your Vinodrai password'}</h2>
        {done ? (
          <p>Sign in to the Vinodrai app with your username or email and the new password.</p>
        ) : (
          <>
            {field('password', 'New password', {}, true, 'password', {
              minLength: 8,
              maxLength: 128,
              autoComplete: 'new-password',
            })}
            {field('confirm', 'Confirm password', {}, true, 'password', {
              minLength: 8,
              maxLength: 128,
              autoComplete: 'new-password',
            })}
            <small>Use at least 8 characters.</small>
            {error && <p role="alert">{error}</p>}
            <Button type="submit" primary disabled={busy || !token}>
              {busy ? 'Saving…' : 'Save password'}
            </Button>
            {!token && <p>Reopen your original setup link.</p>}
          </>
        )}
      </form>
    </div>
  )
}
