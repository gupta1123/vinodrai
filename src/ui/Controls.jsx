import { Pages } from './Pagination'
import * as Menu from '@radix-ui/react-dropdown-menu'
import { usePopupHost } from './Pickers'
import { Search } from 'lucide-react'
import React, { useRef, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ellipsis, X } from 'lucide-react'
export function Button({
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
export function IconBtn({ icon: Icon, label, ...props }) {
  return (
    <button type="button" className="icon" title={label} aria-label={label} {...props}>
      <Icon />
    </button>
  )
}

export function Drawer({ title, close, children, kind = '' }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return createPortal(
    <dialog
      ref={ref}
      className={kind}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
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

export function ActionMenu({ label, items, icon: Icon = Ellipsis, trigger }) {
  const [host, ref] = usePopupHost()
  return (
    <Menu.Root modal={false}>
      <span className="menu-anchor">
        <Menu.Trigger
          ref={ref}
          className={trigger ? 'account-trigger' : 'icon'}
          title={label}
          aria-label={label}
        >
          {trigger ?? <Icon />}
        </Menu.Trigger>
      </span>
      <Menu.Portal container={host}>
        <Menu.Content className="sc-popup" align="end" sideOffset={4} collisionPadding={8} loop>
          {items.map(([name, Glyph, act, danger], index) => (
            <React.Fragment key={name}>
              {danger && index > 0 && !items[index - 1][3] && (
                <Menu.Separator className="sc-divider" />
              )}
              <Menu.Item
                className="sc-item"
                data-danger={danger || undefined}
                onSelect={() => act()}
              >
                <Glyph />
                {name}
              </Menu.Item>
            </React.Fragment>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  )
}
export function Table({
  columns,
  items,
  caption,
  empty = 'No matching records',
  rowKey = (r) => r.id,
}) {
  if (!items.length)
    return (
      <div role="status" className="empty">
        {empty}
      </div>
    )
  return (
    <Pages items={items} label={caption}>
      {(visible, ref) => (
        <table className="ledger" aria-label={caption}>
          <thead>
            <tr>
              {columns.map(([label, , header]) => (
                <th scope="col" key={label}>
                  {header || label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={ref}>
            {visible.map((row, i) => (
              <tr key={rowKey(row) ?? i}>
                {columns.map(([label, cell]) => (
                  <td key={label} data-label={label}>
                    <div>{cell(row)}</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Pages>
  )
}
export function CopyValue({ value }) {
  const [feedback, set] = useState('')
  return (
    <button
      className="copy-value"
      type="button"
      title="Copy serial number"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          set('Copied')
        } catch {
          set('Select to copy')
        }
        setTimeout(() => set(''), 2200)
      }}
    >
      {value} <span role="status">{feedback}</span>
    </button>
  )
}

export function SearchField({ value, set, placeholder }) {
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
export function Tabs({ items, value, set }) {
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
