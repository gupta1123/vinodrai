import React, { useContext, useId, useMemo, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import { PickerChange, usePopupHost } from './Pickers'
import { machineLabel, machineSearchKey } from './library'

export function MachinePicker({
  machines,
  app,
  value,
  defaultValue,
  onPick,
  name,
  label = 'Machine',
  models,
}) {
  const [host, ref] = usePopupHost()
  const mark = useContext(PickerChange)
  const [local, setLocal] = useState(defaultValue || '')
  const [open, show] = useState(false)
  const [query, search] = useState('')
  const [index, highlight] = useState(0)
  const list = useId()
  const options = useMemo(
    () => [
      ...(models
        ? [
            { id: '', text: 'All resources', key: '' },
            { id: 'general', text: 'All machines', key: 'allmachines' },
            ...models.map((m) => ({
              id: 'model:' + m.id,
              text: 'Model · ' + m.code,
              key: machineSearchKey([m.code, m.name].join(' ')),
            })),
          ]
        : []),
      ...machines.map((m) => {
        const text = machineLabel(m, app)
        return { id: m.id, text, key: machineSearchKey(text) }
      }),
    ],
    [machines, models, app],
  )
  const selected = options.find((o) => o.id === (value ?? local))
  const terms = query.trim().split(/\s+/).map(machineSearchKey).filter(Boolean)
  const matches = options.filter((o) => terms.every((term) => o.key.includes(term)))

  function choose(option) {
    if (!option) return
    setLocal(option.id)
    if (name) mark(true)
    onPick?.(option.id)
    show(false)
  }
  function navigate(e) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      choose(matches[index])
    } else if (['ArrowDown', 'ArrowUp'].includes(e.key) && matches.length) {
      e.preventDefault()
      const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length
      highlight(next)
      document.getElementById(list + '-' + next)?.scrollIntoView({ block: 'nearest' })
    }
  }
  return (
    <>
      <Popover.Root
        open={open}
        onOpenChange={(next) => {
          if (next) {
            search('')
            highlight(0)
          }
          show(next)
        }}
      >
        <Popover.Trigger ref={ref} type="button" className="sc-trigger" aria-label={label}>
          <span>{models && !value ? 'Applies to' : selected?.text || 'Choose machine'}</span>
          <ChevronDown />
        </Popover.Trigger>
        <Popover.Portal container={host}>
          <Popover.Content
            className="sc-popup kb-machine-options"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            aria-label={models ? 'Applies to' : 'Find a machine'}
          >
            <input
              role="combobox"
              aria-label={models ? 'Search models and machines' : 'Search machines'}
              autoComplete="off"
              placeholder="Search customer, model or serial number"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={list}
              aria-activedescendant={matches[index] ? list + '-' + index : undefined}
              value={query}
              onKeyDown={navigate}
              onChange={(e) => {
                e.stopPropagation()
                search(e.target.value)
                highlight(0)
                document.getElementById(list).scrollTop = 0
              }}
            />
            <div role="listbox" id={list} aria-label={models ? 'Models and machines' : 'Machines'}>
              {matches.map((option, i) => (
                <div
                  key={option.id}
                  id={list + '-' + i}
                  role="option"
                  className="sc-item"
                  aria-selected={option.id === (selected?.id || '')}
                  data-highlighted={i === index || undefined}
                  onMouseMove={() => highlight(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(option)}
                >
                  {option.text}
                  {option.id === (selected?.id || '') && <Check aria-hidden="true" />}
                </div>
              ))}
            </div>
            {!matches.length && (
              <div className="sc-item" role="status">
                {models ? 'No matching models or machines.' : 'No matching machines.'}
              </div>
            )}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {name && <input type="hidden" name={name} value={selected?.id || ''} />}
    </>
  )
}
