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
import { DocumentPreview, MediaPreview } from './MediaPreview'
import { Contact } from './Resources'
import { applicable, modelFiles, audience } from './library'
import { api } from '../api'
import './knowledge.css'

const types = {
  FAQ: ['FAQs', 'Add FAQ', CircleHelp],
  MANUAL: ['Manuals & Documents', 'Upload document', FileText],
  TROUBLESHOOTING: ['Troubleshooting', 'Add guide', Wrench],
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
function Body({ item: d }) {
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
          variant="card"
          src={d.download_url}
          title={d.title}
          name={d.file_name || d.title}
          stored={d.file || d}
        />
      ) : (
        d.file_name && <DocumentPreview item={d} />
      )}
    </div>
  )
}
function CustomerView({ data, full }) {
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
          ['faq', 'Troubleshooting FAQ'],
          ['contact', 'Contact Us'],
        ]}
      />
      {section === 'contact' ? (
        <Contact info={data.contact} />
      ) : (
        <>
          {!items.length && <p>No {section === 'docs' ? 'documents' : 'questions'} available.</p>}
          {items.map((d) => (
            <details key={d.id} className="kb-preview-row" open={section === 'docs'}>
              <summary>
                {d.model_attachment === 'manual'
                  ? 'Operating manual'
                  : d.model_attachment === 'sheet'
                    ? 'Specification sheet'
                    : d.title}
                <ChevronDown />
              </summary>
              <Body item={d} />
            </details>
          ))}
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
    <Drawer title="Preview as customer" close={close}>
      <div className="fields kb-preview">
        <label>
          Machine
          <Choice
            name="Preview machine"
            value={id}
            set={(v) => {
              pick(v)
              choose('')
            }}
            options={units.map((u) => [u.id, u.code + ' · ' + u.modelName])}
          />
        </label>
        {selected ? (
          <>
            <label>
              {customer.name} · User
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
                    {!full && (
                      <p>
                        {access === 'general'
                          ? 'Documents access is off.'
                          : 'This machine is unavailable to this user.'}{' '}
                        Only general help is available.
                      </p>
                    )}
                    <Remote path={full ? 'machines/' + id + '/support' : 'support'}>
                      {(data) => <CustomerView data={data} full={full} />}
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
  const [kind, tab] = useState(global ? 'FAQ' : 'MANUAL')
  const [state, status] = useState('')
  const [text, search] = useState('')
  const [mid, selectModel] = useState('')
  const [uid, selectUnit] = useState('')
  const [preview, show] = useState(false)
  const [expanded, expand] = useState('')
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
        is_general: !unit && !selectedModel,
        replaces_slot: slot,
      },
    })
  const actions = (
    <>
      <Button icon={Eye} disabled={!candidates.length} onClick={() => show(true)}>
        Preview as customer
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
      const a = document.createElement('a')
      a.href = url
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      a.click()
    } catch (e) {
      app.tell(e.message)
    }
  }
  return (
    <div className="kb">
      {global ? (
        <Head title="Knowledge Base">{actions}</Head>
      ) : (
        <div className="kb-actions">{actions}</div>
      )}
      <Tabs
        items={Object.entries(types).map(([id, [name]]) => [id, name])}
        value={kind}
        set={(v) => {
          tab(v)
          search('')
          expand('')
        }}
      />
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
          <>
            <Choice
              name="Model"
              value={mid}
              set={(v) => {
                selectModel(v)
                selectUnit('')
              }}
              placeholder="All models"
              options={models.map((m) => [m.id, m.code])}
            />
            <Choice
              name="Machine"
              value={uid}
              set={selectUnit}
              placeholder="All machines"
              options={units.map((m) => [m.id, m.code])}
            />
          </>
        )}
        <Choice
          name="Publication status"
          value={state}
          set={status}
          placeholder="All statuses"
          options={[
            ['published', 'Published'],
            ['draft', 'Draft'],
            ...(global ? [['archived', 'Archived']] : []),
          ]}
        />
      </div>
      <Remote path={'admin/documents?doc_type=' + kind} all>
        {(docs) => {
          const files = kind === 'MANUAL' ? modelFiles(models) : []
          const relevant = docs.filter((d) => applicable(d, unit, selectedModel))
          const overridden = new Set(
            relevant
              .filter((d) => unit && d.machine_id === unit.id && d.published && d.replaces_slot)
              .map((d) => d.replaces_slot),
          )
          const rows = [
            ...relevant,
            ...files.filter((d) => applicable(d, unit, selectedModel)),
          ].filter((d) => {
            const label = d.archived ? 'archived' : d.published ? 'published' : 'draft'
            return (
              (!state || state === label) &&
              [
                d.title,
                d.content,
                d.fault_code,
                d.model,
                d.file_name,
                d.is_general ? 'general' : '',
                app.machine(d.machine_id)?.code,
              ]
                .join(' ')
                .toLowerCase()
                .includes(text.trim().toLowerCase())
            )
          })
          return rows.length ? (
            <div className="card">
              <PagedList
                items={rows}
                label={types[kind][0]}
                resetKey={JSON.stringify([kind, mid, uid, state, text, app.revision])}
              >
                {(d) => {
                  const inherited = d.model && unit
                  const source = d.archived
                    ? 'Archived'
                    : d.is_general
                      ? 'General'
                      : d.model
                        ? (inherited ? 'Inherited from ' : 'Model ') + d.model
                        : 'Machine ' + (app.machine(d.machine_id)?.code || d.machine_id)
                  const replaced = d.slot && overridden.has(d.slot)
                  const opened = expanded === d.id
                  const edit = () =>
                    d.catalogue ? app.edit('catalogue', d.catalogue) : app.edit('documents', d)
                  return (
                    <div key={d.id} className="kb-entry">
                      <div className="kb-row">
                        <button
                          type="button"
                          aria-expanded={opened}
                          className="kb-summary"
                          onClick={() => expand(opened ? '' : d.id)}
                        >
                          <Icon />
                          <span>
                            <strong>{d.title}</strong>
                            <small>
                              {[
                                source,
                                d.fault_code,
                                d.replaces_slot &&
                                  'Replaces ' +
                                    (d.replaces_slot === 'sheet'
                                      ? 'specification sheet'
                                      : 'operating manual'),
                                d.file_name,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </small>
                          </span>
                          <ChevronDown />
                        </button>
                        {!d.archived && (
                          <small className="kb-state">
                            {replaced ? 'Overridden' : d.published ? 'Published' : 'Draft'}
                          </small>
                        )}
                        <ActionMenu
                          label={'Actions for ' + d.title}
                          items={[
                            ...(d.file_name || d.download_url
                              ? [['Download PDF', Download, () => download(d)]]
                              : []),
                            ...(inherited && d.slot && !replaced
                              ? [['Replace for this machine', Upload, () => create(d.slot)]]
                              : []),
                            ...(!d.archived
                              ? [
                                  [
                                    d.catalogue
                                      ? 'Edit model files'
                                      : d.is_general
                                        ? 'Edit general resource'
                                        : inherited
                                          ? 'Edit for entire model'
                                          : 'Edit',
                                    Pencil,
                                    edit,
                                  ],
                                ]
                              : []),
                            ...(!d.catalogue && !d.archived
                              ? [['Delete', Trash2, () => app.remove('documents', d), true]]
                              : []),
                          ]}
                        />
                      </div>
                      {opened && <Body item={d} />}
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
                    TROUBLESHOOTING: 'No guides yet.',
                  }[kind]}
            </div>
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
