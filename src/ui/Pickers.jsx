import React, { Children, useCallback, useId, useState } from 'react'
import * as List from '@radix-ui/react-select'
import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronUp, ChevronDown } from 'lucide-react'
import './pickers.css'

// Native modal dialogs make portals attached to document.body inert.
export function usePopupHost() {
  const [host, setHost] = useState()
  const ref = useCallback((node) => {
    if (node) setHost(node.closest('dialog') || undefined)
  }, [])
  return [host, ref]
}
export const PickerChange = React.createContext(() => {})
const empty = '__empty_option__'
function optionValue(option) {
  return String(option.props.value ?? option.props.children)
}
function renderOption(option) {
  if (option.type === 'optgroup')
    return (
      <List.Group key={option.key}>
        <List.Label className="sc-label">{option.props.label}</List.Label>
        {Children.toArray(option.props.children).map(renderOption)}
      </List.Group>
    )
  const value = optionValue(option)
  return (
    <List.Item
      key={value}
      className="sc-item"
      value={value || empty}
      data-value={value}
      disabled={option.props.disabled}
    >
      <List.ItemText>{option.props.children}</List.ItemText>
      <List.ItemIndicator>
        <Check />
      </List.ItemIndicator>
    </List.Item>
  )
}
export function Select({ children, value, defaultValue, name, onChange, required, ...props }) {
  const [host, ref] = usePopupHost()
  const mark = React.useContext(PickerChange)
  // Scroll buttons refocus the selected item when mounted, interrupting touch scrolling.
  const showArrows = !window.matchMedia('(pointer: coarse)').matches
  const options = Children.toArray(children)
  const [local, setLocal] = useState(
    () => defaultValue || (options[0] && optionValue(options[0])) || '',
  )
  const current = String(value ?? local)
  const placeholder =
    required && options[0] && optionValue(options[0]) === ''
      ? options.shift().props.children
      : undefined
  return (
    <>
      <List.Root
        required={required}
        value={current || (required ? '' : empty)}
        onValueChange={(next) => {
          const v = next === empty ? '' : next
          mark(true)
          setLocal(v)
          onChange?.({ target: { value: v } })
        }}
      >
        <List.Trigger ref={ref} className="sc-trigger" {...props}>
          <List.Value placeholder={placeholder} />
          <List.Icon asChild>
            <ChevronDown />
          </List.Icon>
        </List.Trigger>
        <List.Portal container={host}>
          <List.Content
            className="sc-popup sc-list"
            position="popper"
            sideOffset={4}
            collisionPadding={8}
          >
            {showArrows && (
              <List.ScrollUpButton className="sc-scroll">
                <ChevronUp />
              </List.ScrollUpButton>
            )}
            <List.Viewport>{options.map(renderOption)}</List.Viewport>
            {showArrows && (
              <List.ScrollDownButton className="sc-scroll">
                <ChevronDown />
              </List.ScrollDownButton>
            )}
          </List.Content>
        </List.Portal>
      </List.Root>
      {name && <input type="hidden" name={name} value={current} />}
    </>
  )
}
export function ModelInput({ models, defaultValue, onPick, required = true }) {
  const [host, ref] = usePopupHost()
  const mark = React.useContext(PickerChange)
  const [value, set] = useState(defaultValue || '')
  const [open, show] = useState(false)
  const [index, highlight] = useState(0)
  const id = useId()
  const normalizeModel = (s) =>
    s
      .toLowerCase()
      .replace(/×/g, 'x')
      .replace(/[\s_-]/g, '')
  const matches = models.filter((m) =>
    normalizeModel([m.name, m.code, m.series].join(' ')).includes(normalizeModel(value)),
  )
  const visible = open
  function choose(m) {
    mark(true)
    set(m.code || m.name)
    onPick?.(m)
    highlight(0)
    show(false)
  }
  return (
    <Popover.Root open={visible} onOpenChange={show}>
      <Popover.Anchor asChild>
        <input
          ref={ref}
          name="model"
          placeholder="Search the catalogue by model or series"
          required={required}
          autoComplete="off"
          value={value}
          role="combobox"
          aria-expanded={visible}
          aria-autocomplete="list"
          aria-controls={id}
          aria-activedescendant={visible && matches[index] ? id + index : undefined}
          onFocus={(event) => { event.target.select(); show(true) }}
          onClick={() => show(true)}
          onBlur={() => show(false)}
          onChange={(e) => {
            set(e.target.value)
            onPick?.(null)
            highlight(0)
            show(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && visible && matches[index]) {
              e.preventDefault()
              choose(matches[index])
            }
            if (['ArrowDown', 'ArrowUp'].includes(e.key) && matches.length) {
              e.preventDefault()
              show(true)
              const next = visible
                ? (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
                : 0
              highlight(next)
              document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' })
            }
          }}
        />
      </Popover.Anchor>
      <Popover.Portal container={host}>
        <Popover.Content
          role="listbox"
          id={id}
          className="sc-popup sc-models"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            if (e.target.name === 'model') e.preventDefault()
          }}
        >
          {!matches.length && <div className="sc-item" role="status">No matching models. Try a different name or series.</div>}
          {matches.map((m, i) => (
            <div
              key={m.id}
              className="sc-item"
              id={id + i}
              role="option"
              aria-selected={i === index}
              data-highlighted={i === index || undefined}
              onPointerMove={() => highlight(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(m)}
            >
              {m.files?.photo?.thumbnail_url && (
                <img
                  className="model-icon"
                  loading="lazy"
                  alt=""
                  src={m.files.photo.thumbnail_url}
                />
              )}
              {m.name}
              {m.code && m.code !== m.name ? ' (' + m.code + ')' : ''}
              <small>{m.series}</small>
            </div>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
