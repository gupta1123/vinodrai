import { PagedList } from './Pagination'
import { MediaPreview } from './MediaPreview'
import React, { useState } from 'react'
import { ChevronDown, Download, Phone, Mail, Globe, Clock, MapPin } from 'lucide-react'
import { SearchField } from './Controls'
import { words, localTime } from './format'
export function Contact({ info }) {
  if (!info) return <p>No support contact provided.</p>
  const lines = [
    [Phone, 'Phone', info.phone, 'tel:'],
    [Phone, 'Mobile', info.mobile, 'tel:'],
    [Mail, 'Email', info.email, 'mailto:'],
    [Globe, 'Website', info.website, /^https?:\/\//i.test(info.website) ? '' : 'https://'],
    [Clock, 'Hours', info.working_hours],
    [MapPin, 'Address', info.address],
  ]
  return (
    <section className="contact-info">
      {info.company_name && <h3>{info.company_name}</h3>}
      {lines
        .filter(([, , v]) => v)
        .map(([Icon, label, v, prefix]) => (
          <div key={label}>
            <Icon />
            <div>
              <small>{label}</small>
              {prefix !== undefined ? (
                <a className="text-link" href={prefix + v} rel="noreferrer">
                  {v}
                </a>
              ) : (
                v
              )}
            </div>
          </div>
        ))}
    </section>
  )
}
export function Support({ data, render }) {
  const [term, set] = useState('')
  const docs = (data.documents || []).filter((d) =>
    [d.title, d.fault_code, d.doc_type, d.content]
      .join(' ')
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  )
  return (
    <div className="stack">
      <section className="card live">
        <div className="section-title">
          <h2>Manuals and troubleshooting</h2>
          <SearchField placeholder="Search title or fault code" value={term} set={set} />
        </div>
        <PagedList items={docs} label="Documents" resetKey={term}>
          {(d) => (
            <details key={d.id} className="entry">
              <summary>
                <div>
                  <b>{d.title}</b>
                  <small>
                    {[
                      d.model_attachment === 'sheet' ? 'Specification sheet' : words(d.doc_type),
                      d.fault_code,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </div>
                <ChevronDown />
              </summary>
              {d.content && <p>{d.content}</p>}
              {Array.isArray(d.steps) ? (
                <ol>
                  {d.steps.map((step, i) => (
                    <li key={i}>{render(step)}</li>
                  ))}
                </ol>
              ) : (
                d.steps && render(d.steps)
              )}
              {d.download_url?.startsWith('https://') &&
                (d.thumbnail_url ? (
                  <MediaPreview
                    variant="card"
                    title={d.title}
                    src={d.download_url}
                    stored={d}
                    name={d.file_name}
                  />
                ) : (
                  <a
                    className="text-link"
                    href={d.download_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Download />
                    {d.file_name || 'Download PDF'}
                  </a>
                ))}
              {d.updated_at && <small>Updated {localTime(d.updated_at)}</small>}
            </details>
          )}
        </PagedList>
        {!docs.length && (
          <p>{term ? 'No matching documents.' : 'No documents available for this machine.'}</p>
        )}
      </section>
      <section className="card live">
        <h2>Support contact</h2>
        <Contact info={data.contact} />
      </section>
    </div>
  )
}
