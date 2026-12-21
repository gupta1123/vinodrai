import { PagedList } from './Pagination'
import { isTestModel } from './machineRules'
import { missingManuals, modelFiles } from './library'
import { Attachment, ProfilePicker } from './Attachments'
import { MediaPreview } from './MediaPreview'
import { SeriesManager } from './Series'
import React, { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Copy, ChevronRight, Factory, BookOpen, FileText } from 'lucide-react'
import { Tabs, Button, Drawer, SearchField, Table, ActionMenu } from './Controls'
import { Select, PickerChange } from './Pickers'
import './models.css'

const familiesByCode = {
  ANB: 'Armless',
  EN: 'Single station',
  CS: 'Clamshell',
  'VI-3': 'Three arm',
  'VI-4': 'Four arm',
  Duroline: 'Multiple mounting',
  Special: 'Laboratory, rotolining or custom',
  Pulveriser: 'Pulveriser',
  Extruder: 'Extruder',
  'Scrap Grinder': 'Scrap grinder',
}
const fuels = { DIESEL: 'Diesel', GAS_LPG: 'LPG', NATURAL_GAS: 'Natural gas' }
const isAux = (series) => ['Pulveriser', 'Extruder', 'Scrap Grinder'].includes(series)
const normalize = (s) => s.trim().replace(/\s+/g, ' ').toLowerCase()
const codeKey = (s) => normalize(s).replace(/[ -]/g, '').replaceAll('×', 'x')
const measure = (n, unit) =>
  n == null ? '—' : n.toLocaleString('en-GB') + (unit ? ' ' + unit : '')
const fields = {
  layout: ['Arm layout'],
  stations: ['Stations', '', 1],
  spider_mm: ['Spider diameter', 'mm'],
  straight_kg: ['Straight arm limit', 'kg'],
  offset_kg: ['Offset arm limit', 'kg'],
  heat_min: ['Heating', 'min'],
  cool_min: ['Cooling', 'min'],
  handling_min: ['Loading & unloading', 'min'],
  litres_day: ['Daily output', 'L', 1],
  process_c: ['Process temperature', '°C'],
  max_process_c: ['Max. process temperature', '°C'],
  diesel_l_cycle: ['Diesel per cycle', 'L'],
  lpg_kg_cycle: ['LPG per cycle', 'kg'],
  load_hp: ['Electrical load', 'HP'],
  length_m: ['Length', 'm'],
  width_m: ['Width', 'm'],
  height_m: ['Height', 'm'],
  kg_h: ['Rated output', 'kg/h'],
  max_kg_h: ['Upper output', 'kg/h'],
  motor_hp: ['Motor', 'HP'],
  motor_kw: ['Motor', 'kW'],
  total_kw: ['Total power', 'kW'],
  disc_mm: ['Disc diameter', 'mm'],
  screw_mm: ['Screw diameter', 'mm'],
  ld_ratio: ['Screw L/D ratio', ':1'],
  notes: ['Notes'],
  review: ['Needs review'],
  monitoring_profile: ['Monitoring profile'],
  source_url: ['Specification source'],
  manual_url: ['Operating manual'],
  image_url: ['Model photo'],
}
function optionsFor(m) {
  return (
    m.specifications?.configurations ??
    (m.capacity_litres || m.moulds_per_cycle
      ? [{ litres: m.capacity_litres, count: m.moulds_per_cycle }]
      : [])
  )
}
function optionText(c) {
  return (c.count ? c.count + ' × ' : '') + measure(c.litres, 'L')
}
function summary(m) {
  const spec = m.specifications || {}
  if (spec.kg_h) return spec.kg_h + (spec.max_kg_h ? '–' + spec.max_kg_h : '') + ' kg/h'
  const options = optionsFor(m)
  if (options.length)
    return (
      <>
        {optionText(options[0])}
        {options.length > 1 && <small className="model-extra"> +{options.length - 1} more</small>}
      </>
    )
  return spec.spider_mm ? 'Ø ' + measure(spec.spider_mm, 'mm') : '—'
}
function Specifications({ model: m }) {
  const spec = m.specifications || {},
    options = optionsFor(m)
  const rows = [
    ['Model code', m.code],
    ['Series', m.series],
    ['Typical cycle', cycle(m)],
    ['Supported fuels', spec.fuels?.map((f) => fuels[f]).join(', ')],
    ['Default fuel', fuels[m.default_fuel_type]],
    ['Maximum oven temperature', measure(m.max_oven_temp_c, '°C')],
  ]
  for (const [key, [label, unit]] of Object.entries(fields)) {
    const value = spec[key]
    if (value == null || ['review', 'manual_url', 'sheet_url', 'image_url'].includes(key)) continue
    if (key.endsWith('_url')) {
      if (/^https:\/\//i.test(value))
        rows.push([
          label,
          <a href={value} target="_blank" rel="noreferrer" className="text-link">
            Open ↗
          </a>,
        ])
    } else rows.push([label, typeof value === 'number' ? measure(value, unit) : value])
  }
  return (
    <>
      {m.image && (
        <MediaPreview
          photo
          src={m.image}
          title={m.name}
          name={m.files?.photo?.name}
          variant="hero"
          stored={m.files?.photo}
        />
      )}
      {m.files?.photo && !m.files.photo.url && (
        <small>Photo unavailable. Refresh to try again.</small>
      )}
      <div className="model-downloads">
        {[
          ['manual', 'Operating manual'],
          ['sheet', 'Specification sheet'],
        ].map(([slot, label]) => {
          const file = m.files?.[slot]
          const url = file?.url || spec[slot + '_url']
          return /^https:\/\//i.test(url) ? (
            <MediaPreview
              key={slot}
              src={url}
              title={label}
              name={file?.name}
              variant="card"
              stored={file}
            />
          ) : file ? (
            <small key={slot}>{label} unavailable. Refresh to try again.</small>
          ) : null
        })}
      </div>
      {(!m.specifications || spec.review) && (
        <p className="model-note">
          {spec.review || 'Legacy record. Confirm these specifications before use.'}
        </p>
      )}
      {options.length > 0 && (
        <>
          <h3>Mould configurations</h3>
          <div className="model-options">
            {options.map((c, i) => (
              <div key={i}>
                <strong>{optionText(c)}</strong>
                <span>
                  {[c.arm && c.arm + ' arm', c.daily && c.daily + ' tanks/day']
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
      <dl>
        {rows
          .filter(([, v]) => v && v !== '—')
          .map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
      </dl>
    </>
  )
}
function cycle(m) {
  const a = m.typical_cycle_min_mins,
    b = m.typical_cycle_max_mins
  if (a == null) return b == null ? '—' : 'Up to ' + b + ' min'
  if (b == null) return 'From ' + a + ' min'
  return (a === b ? a : a + '–' + b) + ' min'
}
export function ModelDirectory({
  Resources,
  models,
  machines,
  edit,
  Head,
  Data,
  catalogueSeries,
  load,
}) {
  const [view, setView] = useState('details')
  const [managing, manage] = useState(false)
  const [params, change] = useSearchParams()
  const review = params.get('review') === '1'
  const q = params.get('q') || '',
    series = params.get('series') || ''
  const catalogue = models.filter((m) => m.catalogued)
  const visibleModels = catalogue.filter((m) => params.get('test') === '1' || !isTestModel(m))
  const missing = new Set(missingManuals(visibleModels, modelFiles(visibleModels)))
  const missingOnly = params.get('manual') === 'missing'
  const families = [...new Set(catalogue.map((m) => m.series))].sort()
  const selected = catalogue.find((m) => m.id === params.get('model'))
  const byModel = new Map()
  for (const unit of machines) {
    if (!byModel.has(unit.model)) byModel.set(unit.model, [])
    byModel.get(unit.model).push(unit)
  }
  function filter(k, v) {
    const next = new URLSearchParams(params)
    if (v) next.set(k, v)
    else next.delete(k)
    change(next, { replace: true })
  }
  const rows = visibleModels
    .filter(
      (m) =>
        (!missingOnly || missing.has(m)) &&
        (!series || series === m.series) &&
        (!review || !m.specifications || m.specifications.review) &&
        (normalize([m.name, m.code, m.series, familiesByCode[m.series]].join(' ')).includes(
          normalize(q),
        ) ||
          codeKey(m.code).includes(codeKey(q))),
    )
    .sort(
      (a, b) =>
        a.series.localeCompare(b.series) || a.code.localeCompare(b.code, 'en', { numeric: true }),
    )
  const close = () => {
    setView('details')
    filter('model', '')
  }
  const add = (m) => edit('machines', { model_id: m.id })
  const modify = (m) => {
    close()
    edit('catalogue', m)
  }
  const duplicate = (m) => edit('catalogue', { copy: m.id })
  return (
    <>
      {managing && (
        <SeriesManager
          series={catalogueSeries || []}
          models={catalogue}
          load={load}
          close={() => manage(false)}
          onChange={(from, to) => {
            if (from && series === from) filter('series', to || '')
          }}
        />
      )}
      <Head title="Machine Models">
        <Button onClick={() => manage(true)}>Manage series</Button>
        <Button primary icon={Plus} onClick={() => edit('catalogue')}>
          Add model
        </Button>
      </Head>
      <div className="tools model-tools">
        <SearchField
          value={q}
          set={(v) => filter('q', v)}
          placeholder="Search model name or code"
        />
        <Select
          aria-label="Series"
          value={series}
          onChange={(e) => filter('series', e.target.value)}
        >
          <option value="">All series</option>
          {families.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </Select>
        <Button
          className="review-filter"
          aria-pressed={review}
          onClick={() => filter('review', review ? '' : '1')}
        >
          Needs review
        </Button>
        {catalogue.some(isTestModel) && (
          <Button
            aria-pressed={params.get('test') === '1'}
            onClick={() => filter('test', params.get('test') === '1' ? '' : '1')}
          >
            {params.get('test') === '1' ? 'Hide test models' : 'Show test models'}
          </Button>
        )}
        {(q || series || review || missingOnly) && (
          <Button onClick={() => change({}, { replace: true })}>Clear filters</Button>
        )}
        <span>
          {rows.length} {rows.length === 1 ? 'model' : 'models'}
        </span>
      </div>
      <div className="manual-coverage">
        <span>
          Operating manuals attached to {visibleModels.length - missing.size} of{' '}
          {visibleModels.length} models
        </span>
        {(missing.size > 0 || missingOnly) && (
          <Button
            aria-pressed={missingOnly}
            onClick={() => filter('manual', missingOnly ? '' : 'missing')}
          >
            Missing manuals ({missing.size})
          </Button>
        )}
      </div>
      <div className="card model-table">
        <Table
          caption="Machine models"
          items={rows}
          empty={
            catalogue.length
              ? 'No models match these filters.'
              : 'No models yet. Add your first model to start registering machines.'
          }
          columns={[
            [
              'Model',
              (m) => (
                <div className="model-identity">
                  {m.image ? (
                    <MediaPreview
                      photo
                      src={m.image}
                      title={m.name}
                      name={m.files?.photo?.name}
                      variant="thumb"
                      stored={m.files?.photo}
                    />
                  ) : (
                    <span className="model-placeholder" aria-label="No model photo">
                      <Factory />
                    </span>
                  )}
                  <button className="model-title" onClick={() => filter('model', m.id)}>
                    {m.name}
                    {codeKey(m.code) !== codeKey(m.name) && <small>{m.code}</small>}
                    {(!m.specifications || m.specifications.review) && (
                      <small className="model-review">Needs review</small>
                    )}
                  </button>
                  <span className="model-indicators">
                    {(m.files?.manual?.url || m.specifications?.manual_url) && (
                      <BookOpen aria-label="Operating manual available" role="img">
                        <title>Operating manual available</title>
                      </BookOpen>
                    )}
                    {(m.files?.sheet?.url || m.specifications?.sheet_url) && (
                      <FileText aria-label="Specification sheet available" role="img">
                        <title>Specification sheet available</title>
                      </FileText>
                    )}
                  </span>
                </div>
              ),
            ],
            ['Series', (m) => m.series],
            ['Capacity / output', summary],
            [
              'Electrical load',
              (m) =>
                m.specifications?.total_kw
                  ? measure(m.specifications.total_kw, 'kW')
                  : measure(m.specifications?.load_hp, 'HP'),
            ],
            ['Typical cycle', cycle],
            [
              'Machines',
              (m) => (
                <button
                  className="model-count"
                  aria-label={'Machines for ' + m.code}
                  onClick={() => filter('model', m.id)}
                >
                  {byModel.get(m.id)?.length || 0}
                  <ChevronRight />
                </button>
              ),
            ],
            [
              'Actions',
              (m) => (
                <ActionMenu
                  label={'Actions for ' + m.code}
                  items={[
                    ['Edit model', Pencil, () => modify(m)],
                    ['Duplicate model', Copy, () => duplicate(m)],
                    ...(!isTestModel(m) ? [['Add machine', Plus, () => add(m)]] : []),
                  ]}
                />
              ),
            ],
          ]}
        />
      </div>
      {selected && (
        <Drawer title={selected.name} close={close} kind={view === 'resources' ? 'wide-panel' : ''}>
          <div className="fields model-preview">
            <Tabs
              value={view}
              set={setView}
              items={[
                ['details', 'Details'],
                ['resources', 'Resources'],
              ]}
            />
            {view === 'resources' ? (
              <Resources model={selected} />
            ) : (
              <>
                <Specifications model={selected} />
                {Object.keys(selected.specs_json || {}).length > 0 && (
                  <details>
                    <summary>Additional specifications</summary>
                    <Data data={selected.specs_json} />
                  </details>
                )}
                <h3>Registered machines</h3>
                {byModel.has(selected.id) ? (
                  <PagedList
                    items={byModel.get(selected.id)}
                    label="Registered machines"
                    className="registered-models"
                  >
                    {(unit) => (
                      <Link className="text-link" key={unit.id} to={'/machines/' + unit.id}>
                        {unit.code} {unit.nickname}
                        <ChevronRight />
                      </Link>
                    )}
                  </PagedList>
                ) : (
                  <p>No machines registered for this model.</p>
                )}
              </>
            )}
          </div>
          <footer>
            <Button icon={Pencil} onClick={() => modify(selected)}>
              Edit model
            </Button>
            <Button
              disabled={isTestModel(selected)}
              primary
              icon={Plus}
              onClick={() => add(selected)}
            >
              Add machine
            </Button>
          </footer>
        </Drawer>
      )}
    </>
  )
}

function Rating({ name, label, unit, initial, whole = false }) {
  return (
    <label>
      {label}
      {unit ? ' (' + unit + ')' : ''}
      <input
        type="number"
        min={whole ? 1 : 0.01}
        step={whole ? 1 : 0.01}
        max={name === 'max_oven_temp_c' ? 9999.99 : 2147483647}
        name={name}
        defaultValue={initial ?? ''}
      />
    </label>
  )
}
function SpecGroup({ title, children }) {
  return (
    <details
      className="spec-group"
      onInvalidCapture={(e) => {
        e.currentTarget.open = true
      }}
    >
      <summary>
        {title}
        <ChevronRight size={16} />
      </summary>
      <section>{children}</section>
    </details>
  )
}
function Configurations({ model }) {
  const mark = React.useContext(PickerChange)
  const [items, setItems] = useState(() => {
    const existing = optionsFor(model)
    return (existing.length ? existing : [{}]).map((c, id) => ({ ...c, id }))
  })
  const next = React.useRef(items.length)
  function update(list) {
    setItems(list)
    mark(true)
  }
  return (
    <SpecGroup title="Mould configurations">
      <p>Use one row per supported combination. Leave unknown values blank.</p>
      {items.map((item, i) => (
        <div className="model-config" key={item.id}>
          <div className="model-config-heading">
            <strong>Option {i + 1}</strong>
            <Button onClick={() => update(items.filter((c) => c !== item))}>Remove</Button>
          </div>
          <div className="model-pair">
            <Rating
              name={'litres_' + item.id}
              label="Tank size"
              unit="L"
              whole
              initial={item.litres}
            />
            <Rating name={'count_' + item.id} label="Mould count" whole initial={item.count} />
            <label>
              Arm
              <Select name={'arm_' + item.id} defaultValue={item.arm || ''}>
                <option value="">Unspecified</option>
                <option value="Straight">Straight</option>
                <option value="Offset">Offset / L</option>
                <option value="U">U-arm</option>
              </Select>
            </label>
            <Rating name={'daily_' + item.id} label="Tanks per day" whole initial={item.daily} />
          </div>
        </div>
      ))}
      {items.length < 32 && (
        <Button
          className="add-option"
          icon={Plus}
          onClick={() => update([...items, { id: next.current++ }])}
        >
          Add configuration
        </Button>
      )}
    </SpecGroup>
  )
}
function TechnicalFields({ model, series }) {
  const spec = model.specifications || {}
  const aux = isAux(series),
    duro = series === 'Duroline'
  const [range, setRange] = useState(
    model.typical_cycle_min_mins !== model.typical_cycle_max_mins &&
      !!(model.typical_cycle_min_mins || model.typical_cycle_max_mins),
  )
  const [selected, setSelected] = useState(spec.fuels || [])
  const [fuel, setFuel] = useState(model.default_fuel_type || '')
  function inputs(keys) {
    return (
      <div className="model-pair">
        {keys.map((k) => {
          const [label, unit, whole] = fields[k]
          return unit !== undefined ? (
            <Rating key={k} label={label} unit={unit} name={k} whole={whole} initial={spec[k]} />
          ) : (
            <label key={k}>
              {label}
              <input
                name={k}
                type={k.endsWith('_url') ? 'url' : 'text'}
                placeholder={k.endsWith('_url') ? 'https://' : undefined}
                maxLength={k.endsWith('_url') ? 2048 : 500}
                defaultValue={
                  model.copiedFrom && ['review', 'source_url'].includes(k) ? '' : spec[k] || ''
                }
              />
            </label>
          )
        })}
      </div>
    )
  }
  const mechanical = aux
    ? [
        'kg_h',
        'max_kg_h',
        ...(series === 'Extruder'
          ? ['motor_kw', 'total_kw', 'screw_mm', 'ld_ratio']
          : ['motor_hp', ...(series === 'Pulveriser' ? ['disc_mm'] : [])]),
      ]
    : [
        'layout',
        'stations',
        ...(['Duroline', 'CS', 'VI-3', 'VI-4', 'Special', '__new'].includes(series)
          ? ['spider_mm', 'straight_kg', 'offset_kg']
          : []),
      ]
  return (
    <>
      <SpecGroup title={aux ? 'Output & drive' : 'Machine configuration'}>
        {inputs(mechanical)}
      </SpecGroup>
      {!aux && !duro && <Configurations model={model} />}
      {!aux && (
        <>
          {!duro && (
            <SpecGroup title="Production">
              <div className="model-pair">
                <label>
                  Cycle time
                  <Select
                    value={range ? 'range' : 'single'}
                    onChange={(e) => setRange(e.target.value === 'range')}
                  >
                    <option value="single">Typical duration</option>
                    <option value="range">Range</option>
                  </Select>
                </label>
                <Rating
                  name="typical_cycle_min_mins"
                  label={range ? 'Minimum cycle' : 'Typical cycle'}
                  unit="min"
                  whole
                  initial={model.typical_cycle_min_mins}
                />
                {range && (
                  <Rating
                    name="typical_cycle_max_mins"
                    label="Maximum cycle"
                    unit="min"
                    whole
                    initial={model.typical_cycle_max_mins}
                  />
                )}
              </div>
              {inputs(['heat_min', 'cool_min', 'handling_min', 'litres_day'])}
            </SpecGroup>
          )}
          <SpecGroup title="Heating & fuel">
            {inputs(['process_c', 'max_process_c'])}
            <Rating
              name="max_oven_temp_c"
              label="Maximum oven temperature"
              unit="°C"
              initial={model.max_oven_temp_c}
            />
            <strong>Supported fuels</strong>
            <div className="fuel-list">
              {Object.entries(fuels).map(([k, v]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    name={'fuel_' + k}
                    checked={selected.includes(k)}
                    onChange={(e) => {
                      const list = e.target.checked
                        ? [...selected, k]
                        : selected.filter((f) => f !== k)
                      setSelected(list)
                      if (!list.includes(fuel)) setFuel('')
                    }}
                  />
                  {v}
                </label>
              ))}
            </div>
            <label>
              Default fuel for new machines
              <Select
                name="default_fuel_type"
                value={fuel}
                onChange={(e) => setFuel(e.target.value)}
              >
                <option value="">Unspecified</option>
                {Object.entries(fuels)
                  .filter(([k]) => !selected.length || selected.includes(k))
                  .map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
              </Select>
            </label>
            {!duro && inputs(['diesel_l_cycle', 'lpg_kg_cycle'])}
          </SpecGroup>
        </>
      )}
      <SpecGroup title="Installation">
        {inputs(['load_hp', 'length_m', 'width_m', 'height_m'])}
      </SpecGroup>
      <SpecGroup title="References & monitoring">
        {inputs(['source_url', 'notes', 'review'])}
      </SpecGroup>
    </>
  )
}

export function ModelFields({ model, models, editing, catalogueSeries, profiles }) {
  const catalogue = models.filter((m) => m.catalogued)
  const families =
    catalogueSeries?.map((s) => s.name) ||
    [...new Set([...Object.keys(familiesByCode), ...catalogue.map((m) => m.series)])].sort()
  const [series, setSeries] = useState(model.series || (families.length ? '' : '__new'))
  const template = catalogueSeries?.find((s) => s.name === series)?.template || series
  const [code, setCode] = useState(model.model_code || '')
  const duplicate = !editing && catalogue.some((m) => codeKey(m.code) === codeKey(code))
  return (
    <div className="model-form">
      <section>
        <h3>Model details</h3>
        {model.copiedFrom && (
          <p>Using specifications from {model.copiedFrom}. Check the ratings before saving.</p>
        )}
        <div className="model-pair">
          <label>
            Series
            <Select
              aria-label="Series"
              required
              name={series === '__new' ? undefined : 'series'}
              value={series}
              onChange={(e) => {
                if (
                  series &&
                  series !== e.target.value &&
                  !window.confirm('Changing series clears the specification fields. Continue?')
                )
                  return
                setSeries(e.target.value)
              }}
            >
              <option value="">Choose series</option>
              {families.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
              <option value="__new">Add new series</option>
            </Select>
          </label>
          {series === '__new' && (
            <label>
              New series
              <input name="series" maxLength={100} placeholder="e.g. EN" required />
            </label>
          )}
        </div>
        <div className="model-pair">
          <label>
            Model code
            <input
              name="model_code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={100}
              required
              readOnly={editing}
              placeholder={
                series === 'Duroline'
                  ? 'e.g. VEPL-4A-3200'
                  : series === 'EN'
                    ? 'e.g. EN-2000'
                    : 'Enter model code'
              }
              aria-invalid={duplicate}
            />
          </label>
          <label>
            Display name (optional)
            <input
              name="display_name"
              maxLength={100}
              defaultValue={model.display_name || ''}
              placeholder={code.trim() || 'Defaults to the model code'}
            />
          </label>
        </div>
        {duplicate && <p role="alert">This model code is already in use.</p>}
      </section>
      <div className="model-files">
        <h3>Photo & documents</h3>
        {[
          ['photo', 'Model photo'],
          ['manual', 'Operating manual'],
          ['sheet', 'Specification sheet'],
        ].map(([slot, title]) => (
          <Attachment
            key={slot}
            slot={slot}
            title={title}
            stored={!model.copiedFrom && model.files?.[slot]}
            url={
              !model.copiedFrom &&
              model.specifications?.[slot === 'photo' ? 'image_url' : slot + '_url']
            }
          />
        ))}
        <ProfilePicker
          profiles={profiles}
          modelId={model.id}
          current={!model.copiedFrom && model.specifications?.monitoring_profile}
        />
      </div>
      {series && (
        <>
          <p className="model-note">
            {familiesByCode[template] || 'Custom series'} · Specifications are optional. Leave
            unconfirmed values blank.
          </p>
          <TechnicalFields
            key={series}
            model={series === model.series ? model : {}}
            series={template}
          />
        </>
      )}
    </div>
  )
}
export function modelPayload(data, model, models) {
  const code = data.model_code.trim().replace(/\s+/g, ' '),
    series = data.series?.trim().replace(/\s+/g, ' ')
  if (!code || !series) throw Error('Enter the series and model code.')
  if (!model.id && models.some((m) => m.catalogued && codeKey(m.code) === codeKey(code)))
    throw Error('This model code is already in use.')
  const min = data.typical_cycle_min_mins ?? null,
    max = 'typical_cycle_max_mins' in data ? data.typical_cycle_max_mins : min
  if (min != null && max != null && max < min)
    throw Error('Maximum cycle must be at least the minimum cycle.')
  const configurations = []
  for (const name of Object.keys(data).filter(
    (k) => k.startsWith('litres_') && k !== 'litres_day',
  )) {
    const id = name.slice(7),
      litres = data[name],
      count = data['count_' + id],
      arm = data['arm_' + id],
      daily = data['daily_' + id]
    if (!litres && !count && !arm && !daily) continue
    if (!litres) throw Error('Enter a tank size for each configuration.')
    if (
      configurations.some(
        (c) =>
          c.litres === litres && c.count === (count || undefined) && c.arm === (arm || undefined),
      )
    )
      throw Error('This mould configuration is listed twice.')
    configurations.push({
      litres,
      count: count || undefined,
      arm: arm || undefined,
      daily: daily || undefined,
    })
  }
  const specifications = {
    configurations,
    fuels: Object.keys(fuels).filter((k) => data['fuel_' + k]),
  }
  for (const k of Object.keys(fields)) {
    const v = typeof data[k] === 'string' ? data[k].trim() : data[k]
    if (v == null || v === '') continue
    if (k.endsWith('_url') && !/^https:\/\//i.test(v)) throw Error('Use HTTPS for reference links.')
    specifications[k] = v
  }
  if (data.max_kg_h && (!data.kg_h || data.max_kg_h < data.kg_h))
    throw Error('Upper output must be at least the rated output.')
  if (data.max_process_c && data.process_c > data.max_process_c)
    throw Error('Process temperature exceeds its maximum.')
  if (series === '__new') throw Error('Choose another series name.')
  const family = [...models.filter((m) => m.catalogued).map((m) => m.series)].find(
    (s) => normalize(s) === normalize(series),
  )
  if (model.id) {
    for (const k of ['image_url', 'manual_url', 'sheet_url'])
      if (model.specifications?.[k]) specifications[k] = model.specifications[k]
  }
  const only = configurations.length === 1 ? configurations[0] : null
  return {
    series: family || series,
    display_name: data.display_name.trim() || code,
    default_fuel_type: data.default_fuel_type || null,
    specifications,
    capacity_litres: only?.litres ?? null,
    moulds_per_cycle: only?.count ?? null,
    typical_cycle_min_mins: min,
    typical_cycle_max_mins: max,
    max_oven_temp_c: data.max_oven_temp_c ?? null,
    ...(model.id ? { updated_at: model.updated_at } : { model_code: code }),
  }
}
