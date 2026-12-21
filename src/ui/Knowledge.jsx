import React, { useState } from 'react'
import {
  Plus,
  Eye,
  Pencil,
  Trash2,
  Download,
  FileText,
  ChevronDown,
  CircleHelp,
  Wrench,
  Upload,
} from 'lucide-react'
import { Button, Drawer, Tabs, SearchField, ActionMenu } from './Controls'
import { Select } from './Pickers'
import { PagedList } from './Pagination'
import { DocumentPreview, MediaPreview, downloadFile } from './MediaPreview'
import { Contact } from './Resources'
import { MachinePicker } from './MachinePicker'
import { applicable, machineLabel, modelFiles, audience, hasContact, publication } from './library'
import { api } from '../api'
import { Link } from 'react-router-dom'
import './knowledge.css'

const types = {
  MANUAL: ['Documents', 'Add document', FileText],
  FAQ: ['FAQs', 'Add FAQ', CircleHelp],
  TROUBLESHOOTING: ['Troubleshooting', 'Add troubleshooting guide', Wrench],
}
function Choice({ name, value, set, options, placeholder }) {
  return (
    <Select aria-label={name} value={value} onChange={(e) => set(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(([id, label]) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </Select>
  )
}
function Body({ item: d, variant = 'card' }) {
  return (
    <div className="kb-body">
      {d.content && d.content !== d.steps?.join('\n') && <p>{d.content}</p>}
      {!!d.steps?.length && (
        <ol>
          {d.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
      )}
      {d.download_url ? (
        <MediaPreview
          variant={variant}
          src={d.download_url}
          title={d.title}
          name={d.file_name || d.title}
          stored={d.file || d}
        />
      ) : (
        d.file_name && <DocumentPreview item={d} variant={variant} />
      )}
    </div>
  )
}
function CustomerView({ data, full, close }) {
  const [section, show] = useState(full ? 'docs' : 'faq')
  const items = data.documents.filter((d) =>
    section === 'docs' ? d.doc_type === 'MANUAL' : d.doc_type !== 'MANUAL',
  )
  return (
    <>
      <Tabs
        value={section}
        set={show}
        items={[
          ...(full ? [['docs', 'Documents']] : []),
          ['faq', 'FAQs & troubleshooting'],
          ['contact', 'Contact Us'],
        ]}
      />
      {section === 'contact' ? (
        <>
          {data.contact && <Contact info={data.contact} />}
          {!hasContact(data.contact) && <p>No support details available.</p>}
          <Link className="text-link" to="/contact" onClick={close}>
            Manage support contact
          </Link>
        </>
      ) : (
        <>
          {!items.length && (
            <p>No {section === 'docs' ? 'documents' : 'help articles'} available.</p>
          )}
          {items.map((d) =>
            d.download_url && section === 'docs' ? (
              <Body
                key={d.id}
                item={{
                  ...d,
                  title:
                    d.model_attachment === 'manual'
                      ? 'Operating manual'
                      : d.model_attachment === 'sheet'
                        ? 'Specification sheet'
                        : d.title,
                }}
              />
            ) : (
              <details key={d.id} className="kb-preview-row" open={section === 'docs'}>
                <summary>
                  {d.title}
                  <ChevronDown />
                </summary>
                <Body item={d} />
              </details>
            ),
          )}
        </>
      )}
    </>
  )
}
function Preview({ app, units, initial, close, Remote }) {
  const [id, pick] = useState(initial?.id || units[0]?.id)
  const [person, choose] = useState('')
  const m = units.find((u) => u.id === id)
  const customer = app.customer(m?.customer)
  const users = customer?.users || []
  const selected = users.find((u) => u.id === person) || users.find((u) => u.is_active) || users[0]
  return (
    <Drawer title="Customer view" close={close}>
      <div className="fields kb-preview">
        <small>Preview based on saved permissions. This does not test sign-in.</small>
        {units.length === 1 ? (
          <strong>{machineLabel(m, app)}</strong>
        ) : (
          <label>
            Machine
            <MachinePicker
              label="Preview machine"
              machines={units}
              app={app}
              value={id}
              onPick={(v) => {
                pick(v)
                choose('')
              }}
            />
          </label>
        )}
        {selected ? (
          <>
            <label>
              {customer.name} · Preview as
              <Choice
                name="Preview user"
                value={selected.id}
                set={choose}
                options={users.map((u) => [u.id, u.name + ' · ' + (u.username || u.email)])}
              />
            </label>
            <Remote key={id + selected.id} path={'client/users/' + selected.id}>
              {(user) => {
                const access = audience(user, m, customer)
                if (access === 'blocked') return <p>This account cannot sign in.</p>
                const full = access === 'full'
                return (
                  <>
                    <div className="kb-access">
                      {user.role === 'CLIENT_ADMIN' ? 'Client admin' : 'Client user'} ·{' '}
                      {full ? 'Documents access enabled' : 'General help only'}
                    </div>
                    {!full && (
                      <p>
                        {access === 'general'
                          ? 'This user does not have permission to view documents.'
                          : 'This machine is unavailable to this user.'}
                      </p>
                    )}
                    <Remote path={full ? 'machines/' + id + '/support' : 'support'}>
                      {(data) => <CustomerView data={data} full={full} close={close} />}
                    </Remote>
                  </>
                )
              }}
            </Remote>
          </>
        ) : (
          <p>No customer users for this machine.</p>
        )}
      </div>
    </Drawer>
  )
}

export function Knowledge({ app, Head, Remote, machine, model }) {
  const global = !machine && !model
  const [kind, tab] = useState('MANUAL')
  const [state, status] = useState('')
  const [text, search] = useState('')
  const [scope, setScope] = useState('')
  const mid = scope.startsWith('model:') ? scope.slice(6) : ''
  const uid = mid || scope === 'general' ? '' : scope
  const [preview, show] = useState(false)
  const [resourceId, inspect] = useState(null)
  const models = app.models.filter((m) => m.catalogued)
  const selectedModel = model || app.model(mid)
  const units = app.machines.filter((m) => !selectedModel || m.model === selectedModel.id)
  const unit = machine || units.find((m) => m.id === uid)
  const candidates = unit ? [unit] : units
  const [, cta, Icon] = types[kind]
  const create = (slot) =>
    app.open({
      type: 'documents',
      creating: true,
      item: {
        doc_type: kind,
        machine_id: unit?.id,
        model: unit ? undefined : selectedModel?.code,
        is_general: scope === 'general',
        replaces_slot: slot,
      },
    })
  const files = modelFiles(models)
  function target(d) {
    if (d.archived) return 'Archived'
    if (d.is_general) return 'All machines'
    if (d.model) return machine ? 'From model' : d.model
    if (machine) return 'This machine'
    const m = app.machine(d.machine_id)
    return m
      ? (app.customer(m.customer)?.name || 'Machine') + ' · ' + m.code
      : 'Machine unavailable'
  }
  const labels = {
    published: 'Published',
    draft: 'Draft',
    replaced: 'Replaced',
    archived: 'Archived',
  }
  const actions = (
    <>
      <Button icon={Eye} disabled={!candidates.length} onClick={() => show(true)}>
        Preview customer view
      </Button>
      <Button primary icon={kind === 'MANUAL' ? Upload : Plus} onClick={() => create()}>
        {cta}
      </Button>
    </>
  )
  const download = async (d) => {
    try {
      const url = d.download_url || (await api('admin/documents/' + d.id + '/download')).url
      if (!url?.startsWith('https://')) throw Error('No downloadable PDF.')
      await downloadFile(url, d.file_name || d.title + '.pdf')
    } catch (e) {
      app.tell(e.message)
    }
  }
  return (
    <div className="kb">
      {global ? (
        <Head title="Knowledge Base">{actions}</Head>
      ) : (
        <div className="kb-actions">
          <strong>{machine ? 'Machine resources' : 'Model resources'}</strong>
          {actions}
        </div>
      )}
      <Remote path="admin/documents" all>
        {(docs) => {
          const relevant = [...docs, ...files].filter((d) =>
            scope === 'general' ? d.is_general && !d.archived : applicable(d, unit, selectedModel),
          )
          const overridden = new Set(
            relevant
              .filter((d) => unit && d.machine_id === unit.id && d.published && d.replaces_slot)
              .map((d) => d.replaces_slot),
          )
          const current = relevant.find((d) => d.id === resourceId)
          function edit(d, replace = false) {
            if (
              unit &&
              (d.is_general || d.model) &&
              !window.confirm(
                'Changes will apply to ' +
                  (d.is_general ? 'all machines' : 'all machines of model ' + d.model) +
                  '. Continue?',
              )
            )
              return
            inspect(null)
            const options = replace ? { replaceFile: d.slot || 'file' } : {}
            if (d.catalogue) app.edit('catalogue', d.catalogue, options)
            else app.edit('documents', d, options)
          }
          const filtersVisible =
            global || relevant.filter((d) => d.doc_type === kind).length > 5 || !!state || !!text
          const rows = relevant.filter((d) => {
            if (d.doc_type !== kind || (state && state !== publication(d, overridden))) return false
            return [
              d.title,
              target(d),
              d.content,
              d.fault_code,
              d.model,
              d.file_name,
              d.is_general ? 'all machines general' : '',
              app.machine(d.machine_id)?.code,
            ]
              .join(' ')
              .toLowerCase()
              .includes(text.trim().toLowerCase())
          })
          return (
            <>
              {current && (
                <Drawer
                  kind="wide-panel kb-detail"
                  title={current.title}
                  close={() => inspect(null)}
                >
                  <div className="fields">
                    <div className="kb-heading">
                      <span>
                        {current.archived
                          ? 'Archived · Read only'
                          : [target(current), labels[publication(current, overridden)]].join(' · ')}
                      </span>
                      {current.file_name && <small>{current.file_name}</small>}
                      {current.fault_code && <small>Breakdown code · {current.fault_code}</small>}
                    </div>
                    <Body item={current} variant="panel" />
                  </div>
                  {(!current.archived || current.download_url || current.file_name) && (
                    <footer className="kb-commands">
                      {(current.download_url || current.file_name) && (
                        <>
                          <Button icon={Download} onClick={() => download(current)}>
                            Download PDF
                          </Button>
                          {!current.archived && (
                            <Button icon={Upload} onClick={() => edit(current, true)}>
                              {current.catalogue ? 'Replace model PDF' : 'Replace PDF'}
                            </Button>
                          )}
                        </>
                      )}
                      {unit && current.slot && !overridden.has(current.slot) && (
                        <Button
                          onClick={() => {
                            inspect(null)
                            create(current.slot)
                          }}
                        >
                          Replace for this machine only
                        </Button>
                      )}
                      {!current.archived && (
                        <Button primary icon={Pencil} onClick={() => edit(current)}>
                          {current.catalogue ? 'Edit model' : 'Edit'}
                        </Button>
                      )}
                    </footer>
                  )}
                </Drawer>
              )}
              <Tabs
                items={Object.entries(types).map(([id, [name]]) => [
                  id,
                  name,
                  relevant.filter((d) => d.doc_type === id).length,
                ])}
                value={kind}
                set={(v) => {
                  tab(v)
                  status('')
                  search('')
                  inspect(null)
                }}
              />
              {filtersVisible && (
                <div className="kb-filter">
                  <SearchField
                    value={text}
                    set={search}
                    placeholder={
                      kind === 'TROUBLESHOOTING'
                        ? 'Search title or fault code'
                        : kind === 'FAQ'
                          ? 'Search FAQs'
                          : 'Search documents'
                    }
                  />
                  {global && (
                    <MachinePicker
                      label="Applies to"
                      models={models}
                      machines={app.machines}
                      app={app}
                      value={scope}
                      onPick={(v) => {
                        setScope(v)
                        status('')
                      }}
                    />
                  )}
                  <Choice
                    name="Publication status"
                    value={state}
                    set={status}
                    placeholder="All statuses"
                    options={[
                      ['published', 'Published'],
                      ['draft', 'Draft'],
                      ...(global && !scope ? [['archived', 'Archived']] : []),
                      ...(unit && overridden.size ? [['replaced', 'Replaced']] : []),
                    ]}
                  />
                </div>
              )}
              {rows.length ? (
                <div className={global ? 'card kb-directory' : 'card kb-local'}>
                  {global && (
                    <div className="kb-columns" aria-hidden="true">
                      <span>
                        {{ MANUAL: 'Document', FAQ: 'Question', TROUBLESHOOTING: 'Guide' }[kind]}
                      </span>
                      <span>Applies to</span>
                      <span>Status</span>
                      <span>Actions</span>
                    </div>
                  )}
                  <PagedList
                    items={rows}
                    label={types[kind][0]}
                    resetKey={JSON.stringify([kind, scope, state, text, app.revision])}
                  >
                    {(d) => {
                      const inherited = d.model && unit
                      const source = target(d)
                      const statusKey = publication(d, overridden)
                      const replaced = statusKey === 'replaced'
                      const assigned =
                        global && !d.archived && d.machine_id && app.machine(d.machine_id)
                      const more = [
                        ...(inherited && d.slot && !replaced
                          ? [['Replace for this machine only', Upload, () => create(d.slot)]]
                          : []),
                        ...(!d.catalogue && !d.archived
                          ? [['Delete', Trash2, () => app.remove('documents', d), true]]
                          : []),
                      ]
                      return (
                        <div key={d.id} className="kb-entry">
                          <div className="kb-row">
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              aria-label={d.title + ' · ' + source}
                              className="kb-summary"
                              onClick={() => inspect(d.id)}
                            >
                              <Icon />
                              <span>
                                <strong>{d.title}</strong>
                                {d.fault_code && <small>{d.fault_code}</small>}
                                {d.replaces_slot && (
                                  <small>
                                    Replaces{' '}
                                    {d.replaces_slot === 'sheet'
                                      ? 'specification sheet'
                                      : 'operating manual'}
                                  </small>
                                )}
                                {global && kind === 'MANUAL' && d.model && (
                                  <small>
                                    {d.catalogue ? 'Standard model file' : 'Additional document'}
                                  </small>
                                )}
                              </span>
                            </button>
                            <span className="kb-target">
                              {assigned ? (
                                <>
                                  {app.customer(assigned.customer)?.name || 'Machine'}
                                  <small>SN {assigned.code}</small>
                                </>
                              ) : d.archived ? (
                                '—'
                              ) : (
                                source
                              )}
                            </span>
                            <span className="kb-state" data-status={statusKey}>
                              {labels[statusKey]}
                            </span>
                            <div className="kb-row-actions">
                              {!d.archived && (
                                <Button className="kb-edit" onClick={() => edit(d)}>
                                  {d.catalogue ? 'Edit model' : 'Edit'}
                                </Button>
                              )}
                              {more.length > 0 && (
                                <ActionMenu label={'Actions for ' + d.title} items={more} />
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    }}
                  </PagedList>
                </div>
              ) : (
                <div className="empty">
                  {text || state
                    ? 'No matching resources.'
                    : {
                        FAQ: 'No FAQs yet.',
                        MANUAL: 'No documents yet.',
                        TROUBLESHOOTING:
                          'No troubleshooting guides yet. Add a guide to explain how to resolve a fault.',
                      }[kind]}
                </div>
              )}
            </>
          )
        }}
      </Remote>
      {preview && (
        <Preview
          app={app}
          Remote={Remote}
          units={candidates}
          initial={unit}
          close={() => show(false)}
        />
      )}
    </div>
  )
}
