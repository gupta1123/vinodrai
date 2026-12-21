import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Expand,
  FileText,
  ImageOff,
  Maximize,
  Minimize,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { IconBtn } from './Controls'
import { api } from '../api'
import './media-preview.css'

export function fileSize(bytes) {
  return bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.ceil(bytes / 1024) + ' KB'
}

// Share one PDF between the thumbnail and the viewer. Release it on replacement or close.
function useDocument(src, total) {
  const [state, set] = useState({})
  useEffect(() => {
    if (!src) {
      set({})
      return
    }
    const controller = new AbortController()
    let task, href
    async function load() {
      const [pdf, worker, response] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        fetch(src, { signal: controller.signal, referrerPolicy: 'no-referrer' }),
      ])
      if (!response.ok) throw Error()
      let blob
      if (total && response.body) {
        const reader = response.body.getReader()
        const chunks = []
        let received = 0
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          chunks.push(value)
          received += value.byteLength
          set({ progress: Math.min(99, Math.round((received * 100) / total)) })
        }
        blob = new Blob(chunks, { type: 'application/pdf' })
      } else blob = await response.blob()
      const data = await blob.arrayBuffer()
      if (controller.signal.aborted) return
      href = URL.createObjectURL(blob)
      set({ href, size: blob.size })
      pdf.GlobalWorkerOptions.workerSrc = worker.default
      task = pdf.getDocument({ data, isEvalSupported: false })
      const doc = await task.promise
      if (!controller.signal.aborted) set({ href, size: blob.size, doc })
    }
    load().catch(() => {
      if (!controller.signal.aborted) set((previous) => ({ ...previous, error: true }))
    })
    return () => {
      controller.abort()
      task?.destroy()
      if (href) URL.revokeObjectURL(href)
    }
  }, [src, total])
  return state
}

function Page({ doc, number = 1, zoom = 1, small = false }) {
  const ref = useRef(null)
  const [error, fail] = useState(false)
  useEffect(() => {
    const canvas = ref.current
    let stopped = false,
      render
    async function draw() {
      const page = await doc.getPage(number)
      if (stopped) return
      const base = page.getViewport({ scale: 1 })
      const scale = small
        ? 150 / Math.max(base.width, base.height)
        : Math.min((1600 * zoom) / base.width, Math.sqrt(12000000 / (base.width * base.height)))
      const viewport = page.getViewport({ scale })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      render = page.render({ canvas, viewport })
      await render.promise
    }
    draw().catch(() => {
      if (!stopped) fail(true)
    })
    return () => {
      stopped = true
      render?.cancel()
    }
  }, [doc, number, zoom, small])
  if (error)
    return small ? <FileText /> : <p>Cannot display this page. Download the PDF to view it.</p>
  return <canvas ref={ref} role="img" aria-label={'Page ' + number} />
}

export async function downloadFile(href, name) {
  try {
    const response = await fetch(href, { referrerPolicy: 'no-referrer' })
    if (!response.ok) throw Error()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await response.blob())
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  } catch {
    window.open(href, '_blank', 'noopener,noreferrer')
  }
}

function DownloadFile({ href, name, title }) {
  function save(e) {
    if (href.startsWith('blob:')) return
    e.preventDefault()
    return downloadFile(href, name || title)
  }
  return (
    <a
      className="icon"
      download={name || title}
      href={href}
      onClick={save}
      aria-label={'Download ' + title}
      title="Download"
      referrerPolicy="no-referrer"
    >
      <Download />
    </a>
  )
}

function Viewer({
  src,
  title,
  photo,
  doc,
  error,
  close,
  download,
  progress,
  placeholder,
  page: initialPage = 1,
}) {
  const dialog = useRef(null)
  const [page, turn] = useState(initialPage)
  const [zoom, scale] = useState(1)
  const [full, expand] = useState(photo)
  const [broken, fail] = useState(false)
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  return createPortal(
    <dialog
      className="media-viewer"
      data-full={full}
      aria-label={'Preview ' + title}
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault()
        e.stopPropagation()
        close()
      }}
      onClick={(e) => {
        e.stopPropagation()
        if (e.target === dialog.current) close()
      }}
      onKeyDown={(e) => {
        if (!doc) return
        if (e.key === 'ArrowRight' && page < doc.numPages) turn(page + 1)
        if (e.key === 'ArrowLeft' && page > 1) turn(page - 1)
      }}
    >
      <header>
        <strong>{title}</strong>
        {download}
        <IconBtn
          icon={full ? Minimize : Maximize}
          label={full ? 'Exit full screen' : 'Full screen'}
          onClick={() => expand(!full)}
        />
        <IconBtn icon={X} label="Close preview" onClick={close} />
      </header>
      <div className="media-stage" key={page} style={{ '--zoom': zoom }}>
        {error || broken ? (
          <p>
            Preview unavailable.{' '}
            <a href={src} target="_blank" rel="noreferrer">
              Open original
            </a>
          </p>
        ) : photo ? (
          <ProgressiveImage
            src={src}
            fallback={placeholder}
            alt={title}
            onError={() => fail(true)}
          />
        ) : doc ? (
          <Page doc={doc} number={page} zoom={zoom} />
        ) : (
          <div role="status" className="pdf-loading">
            {placeholder && <img src={placeholder} alt="" />}
            <span>{progress == null ? 'Opening PDF…' : 'Loading PDF · ' + progress + '%'}</span>
            <progress max="100" value={progress} />
          </div>
        )}
      </div>
      <div className="media-tools">
        {doc && (
          <>
            <IconBtn
              icon={ChevronLeft}
              label="Previous PDF page"
              disabled={page === 1}
              onClick={() => turn(page - 1)}
            />
            <span aria-live="polite">
              {page} / {doc.numPages}
            </span>
            <IconBtn
              icon={ChevronRight}
              label="Next PDF page"
              disabled={page === doc.numPages}
              onClick={() => turn(page + 1)}
            />
          </>
        )}
        <IconBtn
          icon={ZoomOut}
          label="Zoom out"
          disabled={zoom <= 0.5}
          onClick={() => scale(zoom - 0.25)}
        />
        <button type="button" title="Reset zoom" onClick={() => scale(1)}>
          {zoom * 100}%
        </button>
        <IconBtn
          icon={ZoomIn}
          label="Zoom in"
          disabled={zoom >= 3}
          onClick={() => scale(zoom + 0.25)}
        />
      </div>
    </dialog>,
    document.body,
  )
}

export function MediaPreview(props) {
  // Pagination briefly mounts extra rows to measure their height. Don't fetch those images.
  const [measured, setMeasured] = useState(props.variant !== 'thumb')
  useEffect(() => {
    if (measured) return
    const frame = requestAnimationFrame(() => setMeasured(true))
    return () => cancelAnimationFrame(frame)
  }, [measured])
  if (!measured)
    return (
      <span className="model-placeholder">
        <span className="media-skeleton" />
      </span>
    )
  return <Preview key={props.src} {...props} />
}

export function PdfInput() {
  const [file, select] = useState()
  const [url, show] = useState()
  useEffect(() => {
    if (!file || file.type !== 'application/pdf' || file.size > 10 * 1024 * 1024) {
      show(null)
      return
    }
    const href = URL.createObjectURL(file)
    show(href)
    return () => URL.revokeObjectURL(href)
  }, [file])
  return (
    <div>
      <label>
        PDF attachment
        <input
          type="file"
          name="file"
          accept="application/pdf"
          onChange={(e) => select(e.target.files[0])}
        />
      </label>
      {file && url && (
        <MediaPreview src={url} title="Selected PDF" name={file.name} variant="card" />
      )}
    </div>
  )
}

export function useStoredPreview(path, version) {
  const [record, set] = useState()
  useEffect(() => {
    if (!path) return
    let active = true
    api(path, {}, 'POST')
      .then((data) => {
        if (active) set({ path, version, data })
      })
      .catch(() => {
        if (active) set({ path, version, data: null })
      })
    return () => {
      active = false
    }
  }, [path, version])
  return record?.path === path && record?.version === version ? record?.data : undefined
}

export function DocumentPreview({ item, variant = 'card' }) {
  const file = useStoredPreview('admin/documents/' + item.id + '/preview', item.updated_at)
  if (!file?.url)
    return file === null ? (
      <small>Preview unavailable. Use Download PDF.</small>
    ) : (
      <small>Loading PDF…</small>
    )
  return (
    <MediaPreview
      variant={variant}
      title={item.title}
      src={file.url}
      stored={file}
      name={file.name}
    />
  )
}

function ProgressiveImage({ src, fallback, alt = '', onError }) {
  const [loaded, ready] = useState(false)
  return (
    <>
      {!loaded &&
        (fallback ? (
          <img className="media-placeholder" src={fallback} alt="" />
        ) : (
          <span className="media-skeleton" />
        ))}
      <img
        loading={alt ? 'eager' : 'lazy'}
        decoding="async"
        src={src}
        alt={alt}
        className={loaded ? 'media-ready' : 'media-wait'}
        onLoad={() => ready(true)}
        onError={onError}
      />
    </>
  )
}

function Preview({ src, photo = false, title, name, variant, stored }) {
  const [open, show] = useState(false)
  const [page, turn] = useState(1)
  const [broken, fail] = useState(false)
  const [failedThumb, markFailed] = useState(false)
  const thumb = !failedThumb && stored?.thumbnail_url
  const medium = !failedThumb && stored?.preview_url
  const tile = (variant === 'hero' ? medium : thumb) || src
  const local = src.startsWith('blob:')
  const { doc, href, size, error, progress } = useDocument(
    !photo && (open || local || variant === 'panel') ? src : null,
    stored?.size,
  )
  const bytes = stored?.size || size
  const pages = stored?.pages || doc?.numPages
  const hover = useRef()
  useEffect(() => () => clearTimeout(hover.current), [])
  function preload() {
    if (variant !== 'thumb' || !medium || navigator.connection?.saveData) return
    clearTimeout(hover.current)
    hover.current = setTimeout(() => {
      const img = new Image()
      img.src = medium
    }, 180)
  }
  const download = <DownloadFile href={href || src} name={name} title={title} />
  const card = variant === 'card'
  if (variant === 'panel') {
    if (error) return <p>Preview unavailable. Download the PDF to view it.</p>
    if (!doc) return <p role="status">Loading PDF…</p>
    return (
      <div className="kb-pdf">
        <Page key={page} doc={doc} number={page} />
        <div className="kb-page-tools">
          <IconBtn
            icon={ChevronLeft}
            label="Previous page"
            disabled={page === 1}
            onClick={() => turn(page - 1)}
          />
          <span aria-live="polite">
            Page {page} of {doc.numPages}
          </span>
          <IconBtn
            icon={ChevronRight}
            label="Next page"
            disabled={page === doc.numPages}
            onClick={() => turn(page + 1)}
          />
          <IconBtn icon={Expand} label="Expand PDF" onClick={() => show(true)} />
        </div>
        {open && <Viewer {...{ src, title, doc, download, page }} close={() => show(false)} />}
      </div>
    )
  }
  return (
    <div className={'media-item media-' + variant}>
      <button
        type="button"
        className="media-open"
        aria-label={'Preview ' + title}
        title={'Preview ' + title}
        onClick={() => show(true)}
        onMouseEnter={preload}
        onMouseLeave={() => clearTimeout(hover.current)}
        onFocus={preload}
        onBlur={() => clearTimeout(hover.current)}
      >
        <span className="media-tile">
          {photo ? (
            broken ? (
              <ImageOff />
            ) : (
              <ProgressiveImage
                key={tile}
                src={tile}
                fallback={variant === 'hero' ? thumb : null}
                onError={() => (tile === src ? fail(true) : markFailed(true))}
              />
            )
          ) : thumb ? (
            <ProgressiveImage src={thumb} onError={() => markFailed(true)} />
          ) : doc ? (
            <Page doc={doc} small />
          ) : (
            <FileText />
          )}
          {variant === 'hero' && <Expand />}
        </span>
        {card && (
          <span className="media-description">
            <strong>{title}</strong>
            <small>
              {name || 'PDF'}
              {bytes ? ' · ' + fileSize(bytes) : ''}
              {pages ? ' · ' + pages + (pages === 1 ? ' page' : ' pages') : ''}
            </small>
            <small>{error ? 'Preview unavailable' : 'Preview'}</small>
          </span>
        )}
        {variant === 'upload' && <small>Preview</small>}
      </button>
      {card && download}
      {open && (
        <Viewer
          {...{ src, title, photo, doc, error, download, progress }}
          placeholder={medium || thumb}
          close={() => show(false)}
        />
      )}
    </div>
  )
}
