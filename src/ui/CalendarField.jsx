import React, { useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { PickerChange, usePopupHost } from './Pickers'
import { CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker } from 'react-day-picker'
import { format, parseISO } from 'date-fns'
function Chevron({ orientation }) {
  const Icon = orientation === 'left' ? ChevronLeft : ChevronRight
  return <Icon />
}
export default function DatePicker({ type, name, defaultValue, value, onChange, required }) {
  const [host, ref] = usePopupHost()
  const mark = React.useContext(PickerChange)
  const [open, setOpen] = useState(false)
  const [local, setLocal] = useState(defaultValue || '')
  const current = value ?? local
  const selected = current ? parseISO(current) : undefined
  const timed = type === 'datetime-local'
  const time = current.slice(11, 16) || '00:00'
  function change(next) {
    mark(true)
    setLocal(next)
    onChange?.({ target: { value: next } })
  }
  function pick(day) {
    if (!day) return
    change(format(day, 'yyyy-MM-dd') + (timed ? 'T' + time : ''))
    if (!timed) setOpen(false)
  }
  return (
    <>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          ref={ref}
          type="button"
          className="sc-trigger sc-date"
          data-placeholder={!current || undefined}
        >
          <CalendarIcon />
          <span>
            {selected
              ? format(selected, timed ? 'MMM d, yyyy · HH:mm' : 'MMM d, yyyy')
              : timed
                ? 'Pick date and time'
                : 'Pick a date'}
          </span>
        </Popover.Trigger>
        <Popover.Portal container={host}>
          <Popover.Content
            className="sc-popup sc-calendar"
            align="start"
            sideOffset={4}
            collisionPadding={8}
            aria-label="Choose date"
            onOpenAutoFocus={(event) => event.preventDefault()}
          >
            <DayPicker
              mode="single"
              autoFocus
              showOutsideDays
              defaultMonth={selected}
              selected={selected}
              onSelect={pick}
              components={{ Chevron }}
            />
            {timed && (
              <label className="sc-time">
                Time
                <input
                  type="time"
                  value={time}
                  onChange={(e) => {
                    if (e.target.value)
                      change(
                        (current.slice(0, 10) || format(new Date(), 'yyyy-MM-dd')) +
                          'T' +
                          e.target.value,
                      )
                  }}
                />
              </label>
            )}
            <div className="sc-actions">
              <button type="button" onClick={() => pick(new Date())}>
                Today
              </button>
              {!required && (
                <button
                  type="button"
                  disabled={!current}
                  onClick={() => {
                    change('')
                    setOpen(false)
                  }}
                >
                  Clear
                </button>
              )}
              {timed && (
                <Popover.Close className="primary" type="button">
                  Done
                </Popover.Close>
              )}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
      {name && (
        <input
          className="sc-field"
          tabIndex={-1}
          aria-label={name}
          name={name}
          required={required}
          value={current}
          onChange={() => {}}
          onInvalid={(e) => {
            e.preventDefault()
            setOpen(true)
          }}
        />
      )}
    </>
  )
}
