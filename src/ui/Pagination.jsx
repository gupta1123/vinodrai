import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft } from 'lucide-react'
import './pagination.css'

// Reports can supply more rows without coupling the visible range to API batch boundaries.
export const ReportPage = createContext(null)

export function PagedList({ items, children, className = '', label, resetKey }) {
  return (
    <Pages items={items} label={label} resetKey={resetKey}>
      {(visible, ref) => (
        <div className={className} ref={ref}>
          {visible.map(children)}
        </div>
      )}
    </Pages>
  )
}

export function Pages({ items, label, children, resetKey }) {
  const report = useContext(ReportPage)
  const source = report?.items === items ? report : null
  const key =
    resetKey ??
    (source
      ? label
      : JSON.stringify(
          items.map((r) => r.id ?? r.record_id ?? r.plan_id ?? r.maintenance_id ?? r.bucket),
        ))
  return (
    <MeasuredPage key={key} items={items} label={label} source={source}>
      {children}
    </MeasuredPage>
  )
}

function MeasuredPage({ items, label, children, source }) {
  const body = useRef(null),
    nav = useRef(null),
    moves = useRef([])
  const [cursor, setCursor] = useState({ at: 0 })
  const [measurement, measure] = useState(null)
  const [probe, setProbe] = useState(32)
  const total = source?.total ?? items.length
  const size = measurement?.length === items.length ? measurement.count : null
  const setSize = (count) => measure(count === null ? null : { count, length: items.length })
  const backward = cursor.backward && cursor.at <= items.length
  const limit = size ?? probe
  const start = backward
    ? Math.max(cursor.floor, cursor.at - limit)
    : cursor.at < items.length
      ? cursor.at
      : 0
  const end = backward ? cursor.at : Math.min(items.length, start + limit)
  const paged = start > 0 || end < total
  const canLoad = source?.more && !source.error && !source.busy
  const move = (direction) => {
    if (direction === 'next') {
      moves.current.push(start)
      setCursor({ at: end })
    } else if (direction === 'previous') {
      setCursor({ at: start, backward: true, floor: moves.current.pop() ?? 0 })
    } else {
      moves.current = []
      setCursor({ at: 0 })
    }
    setSize(null)
    const el = body.current
    if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }

  useLayoutEffect(() => {
    const el = body.current
    if (!el || !el.children.length) return
    const dock = document.querySelector('.phone-nav')
    const pane = el.closest('dialog .fields')
    const rect = el.getBoundingClientRect()
    const card = el.closest('.card')
    const padding = card ? parseFloat(getComputedStyle(card).paddingBottom) : 0
    const offset = pane
      ? rect.top - pane.getBoundingClientRect().top + pane.scrollTop
      : rect.top + window.scrollY
    const height = pane ? pane.clientHeight : window.innerHeight - (dock?.offsetHeight || 0)
    const available = height - offset - 12 - padding
    const bounds = Array.from(el.children, (row) => row.getBoundingClientRect())
    const gap = pane ? parseFloat(getComputedStyle(pane).rowGap) || 0 : 0
    const footer = nav.current.offsetHeight + gap + (el.classList.contains('cards') ? 8 : 0)
    // Sections below long charts or filters may begin below the fold.
    const budget =
      available >= bounds[0].height + footer ? available : Math.max(available, height - 92)
    if (rect.width && size === null) {
      const last = bounds.at(-1)
      const room = !paged && last.bottom - rect.top <= budget ? budget : budget - footer
      // Keep cards sharing a grid row together. Previous measures from its end
      // so a resize never skips records between adjacent ranges.
      let count = 0
      for (const row of backward ? [...bounds].reverse() : bounds) {
        const height = backward ? last.bottom - row.top : row.bottom - rect.top
        const sameLine = Math.abs(row.top - (backward ? last : bounds[0]).top) < 1
        if (!sameLine && height > room + 0.5) break
        count++
      }
      const remaining = backward ? start > cursor.floor : end < items.length
      if (count === bounds.length && remaining) setProbe(probe * 2)
      else {
        if (backward) setCursor({ at: end - count })
        setSize(count)
      }
    }
    // Re-probe on geometry changes, not on scrolling or page renders.
    let frame
    const resize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        moves.current = []
        // A dialog is initially display:none until showModal runs.
        if (!rect.width && el.clientWidth) setProbe((n) => n + 1)
        setSize(null)
      })
    }
    let previous = [rect.width, rect.height, offset]
    const observer = new ResizeObserver(() => {
      const box = el.getBoundingClientRect()
      const top = pane
        ? box.top - pane.getBoundingClientRect().top + pane.scrollTop
        : box.top + window.scrollY
      const next = [box.width, box.height, top]
      if (
        next.some((v, i) => Math.abs(v - previous[i]) > 0.5) &&
        !el.querySelector('details[open]')
      )
        resize()
      previous = next
    })
    observer.observe(el)
    if (pane) observer.observe(pane)
    if (dock) observer.observe(dock)
    for (let node = el; node && node !== document.body; node = node.parentElement) {
      for (let prev = node.previousElementSibling; prev; prev = prev.previousElementSibling)
        observer.observe(prev)
      if (node === pane || node.classList.contains('page')) break
    }
    window.addEventListener('resize', resize)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', resize)
    }
  }, [size, start, end, probe, items.length, paged, cursor])
  React.useEffect(() => {
    if (canLoad && size !== null && items.length - end <= size) source.load()
  }, [canLoad, end, items.length, size, source])

  return (
    <>
      {children(items.slice(start, end), body)}
      <nav
        className="results-nav"
        aria-busy={!!(source?.more && end === items.length && !source.error)}
        aria-label={(label || 'Results') + ' pagination'}
        ref={nav}
        data-hidden={!paged || undefined}
      >
        <span aria-live="polite">
          {start + 1}–{end} of {total.toLocaleString('en-GB')}
        </span>
        <div>
          <button
            type="button"
            aria-label="First page"
            title="First page"
            disabled={!start}
            onClick={() => move('first')}
          >
            <ChevronsLeft />
          </button>
          <button
            type="button"
            aria-label="Previous page"
            title="Previous page"
            disabled={!start}
            onClick={() => move('previous')}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            aria-label="Next page"
            title="Next page"
            disabled={end >= items.length}
            onClick={() => move('next')}
          >
            <ChevronRight />
          </button>
        </div>
      </nav>
      {source?.error && (
        <div role="alert">
          {source.error} <button onClick={source.load}>Retry</button>
        </div>
      )}
    </>
  )
}
