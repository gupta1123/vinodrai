import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Factory, ChevronDown } from 'lucide-react'
import { api } from '../api'
import { Select, ModelInput } from './Pickers'
import DatePicker from './CalendarField'
import { Attachment, ProfilePicker } from './Attachments'
import { MediaPreview, useStoredPreview } from './MediaPreview'
import { registerable, stageNames, configLabel, fuels } from './machineRules'
import './machine-editor.css'

export function InstallationPhoto({ x, model }) {
  const file = useStoredPreview(
    x.image_path ? 'admin/machines/' + x.id + '/preview' : null,
    x.image_path,
  )
  return (
    <Attachment
      slot="photo"
      title="Machine photo"
      stored={x.image_path ? file || { url: x.photo_url, name: 'Installation photo' } : null}
      url={x.image_url || x.photo_url}
      fallback={model?.files?.photo?.thumbnail_url || model?.image}
    />
  )
}
function Connections({ x }) {
  const [options, set] = useState([])
  const [error, fail] = useState(false)
  useEffect(() => {
    api('admin/corvina/connections')
      .then((r) => set(r.data.filter((c) => c.is_active)))
      .catch(() => fail(true))
  }, [])
  return (
    <>
      <label>
        Connection
        <Select name="corvina_connection_id" defaultValue={x.corvina_connection_id || ''}>
          <option value="">No connection</option>
          {x.corvina_connection_id && !options.some((o) => o.id === x.corvina_connection_id) && (
            <option value={x.corvina_connection_id}>Current connection</option>
          )}
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} · {o.org_id}
            </option>
          ))}
        </Select>
      </label>
      {error && <small>Could not load connections. Reopen this form to retry.</small>}
      <label>
        Device ID
        <input name="corvina_device_id" defaultValue={x.corvina_device_id || ''} />
      </label>
    </>
  )
}
function ModelInfo({ model, registering }) {
  if (!model) return null
  const s = model.specifications
  return (
    <div className="picked-model">
      {model.image ? (
        <MediaPreview
          variant="thumb"
          title={model.name}
          photo
          src={model.image}
          stored={model.files?.photo}
          name={model.files?.photo?.name}
        />
      ) : (
        <Factory />
      )}
      <div>
        <strong>{model.name}</strong>
        <small>
          {[
            model.series,
            s?.configurations?.length &&
              s.configurations.length +
                (s.configurations.length === 1 ? ' configuration' : ' configurations'),
            s?.load_hp && s.load_hp + ' HP',
            model.capacity_litres && model.capacity_litres.toLocaleString('en-IN') + ' L',
            !registering && model.files?.manual && 'Manual',
            model.files?.sheet && 'Specification sheet',
          ]
            .filter(Boolean)
            .join(' · ')}
        </small>
        {registering && (
          <small>
            {model.files?.manual ? 'Includes the model manual. ' : ''}
            Model specifications and published guides follow this machine automatically.
          </small>
        )}
        {s?.review && <small>Check before assigning · {s.review}</small>}
      </div>
    </div>
  )
}
function OptionalSection({ title, editing, children }) {
  if (editing) return <section><h3>{title}</h3>{children}</section>
  return (
    <details className="registration-extra">
      <summary>{title}<ChevronDown /></summary>
      <section>{children}</section>
    </details>
  )
}

export function MachineEditor({ x, models, customers, machines, profiles, lifecycle, telemetryMode }) {
  const editing = !!x.id
  const list = models.filter(registerable)
  const initial = list.find((m) => m.id === x.model_id)
  const suggestion = editing && !initial && list.find((m) => m.code === x.modelName)
  const [revision, resetInput] = useState(0)
  const [model, pick] = useState(initial)
  const [owner, setOwner] = useState(x.tenant_id || x.customer || '')
  const [status, setStatus] = useState(x.status || 'ACTIVE')
  const [fuel, setFuel] = useState(x.fuel_type || initial?.default_fuel_type || '')
  const [advanced, show] = useState(false)
  const customer = customers.find((c) => c.id === owner)
  const sites = customer?.customer_locations || []
  const locked = !editing && !!x.customer && customer?.active !== false && !!customer
  const [serial, setSerial] = useState(x.serial_number || '')
  const duplicate = serial.trim() && machines.some(m =>
    m.id !== x.id && m.serial_number?.trim().toUpperCase() === serial.trim().toUpperCase()
  )
  const [site, pickSite] = useState(x.installation?.location_id || '')
  const d = x.installation || {}
  const transfer = editing && owner !== x.customer
  const options = model?.specifications?.configurations || []
  const supported = model?.specifications?.fuels
  const fuelOptions = supported?.length ? supported : ['DIESEL', 'GAS_LPG', 'NATURAL_GAS']
  function choose(m) {
    pick(m)
    setFuel(
      m?.id && m.id === initial?.id && editing ? x.fuel_type || '' : m?.default_fuel_type || '',
    )
  }
  return (
    <div className="machine-entry">
      <section>
        {locked ? (
          <div className="registration-owner">
            <span>Registering for</span>
            <strong>{customer.name}</strong>
            <input type="hidden" name="tenant_id" value={owner} />
          </div>
        ) : (
        <label>
          Customer *
          <Select
            name="tenant_id"
            required
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value)
              pickSite(e.target.value === x.customer ? x.installation?.location_id || '' : '')
            }}
          >
            <option value="">Select customer</option>
            {customers
              .filter(
                (c) =>
                  (!editing || lifecycle || c.id === x.customer) &&
                  (c.active !== false || c.id === x.customer),
              )
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </Select>
        </label>
        )}
        {editing && !lifecycle && (
          <small>Customer transfers require the lifecycle database update.</small>
        )}
        {transfer && (
          <div className="transfer-note">
            <strong>
              Transfer {x.code} to {customers.find((c) => c.id === owner)?.name}?
            </strong>
            <p>
              Only ownership will change in this step. The previous customer loses access. Keys and
              sync are disabled. The old installation photo, site, contact, warranty and device
              details are cleared. Machine documents are archived.
            </p>
            <label className="grant">
              <input type="checkbox" name="confirm_transfer" required /> Confirm transfer
            </label>
          </div>
        )}
        {!transfer && (
          <>
            <label className="catalogue-search">
              Machine model *
              <ModelInput
                key={revision}
                required={status !== 'DEACTIVATED' || !!initial}
                models={list}
                defaultValue={model?.code}
                onPick={choose}
              />
              <ChevronDown aria-hidden="true" />
            </label>
            <input type="hidden" name="model_id" value={model?.id || ''} />
            {!initial && editing && !model && (
              <small>
                Previous model “{x.modelName}” is unlinked. Select the matching catalogue record
                before saving.{' '}
                {suggestion && (
                  <button
                    className="text-link"
                    type="button"
                    onClick={() => {
                      choose(suggestion)
                      resetInput((v) => v + 1)
                    }}
                  >
                    Use {suggestion.name}
                  </button>
                )}
              </small>
            )}
            {model ? (
              <ModelInfo model={model} registering={!editing} />
            ) : (
              <small>
                {list.length ? 'Choose a model from the catalogue. ' : 'No models available. '}
                Missing a model?{' '}
                <Link className="text-link" to="/catalogue/new">
                  Add it to the catalogue
                </Link>
                .
              </small>
            )}
            <div className="pair">
              <label>
                Serial number *
                <input
                  name="serial_number"
                  required
                  placeholder="As shown on the machine"
                  value={serial}
                  onChange={e => setSerial(e.target.value)}
                  ref={node => node?.setCustomValidity(duplicate ? 'This serial number is already registered.' : '')}
                  aria-invalid={!!duplicate}
                  autoComplete="off"
                />
                {duplicate && <small role="alert">This serial number is already registered.</small>}
              </label>
              <label>
                Nickname (optional)
                <input name="nickname" placeholder="e.g. Line 2" defaultValue={x.nickname || ''} />
              </label>
            </div>
            {lifecycle && options.length > 0 && (
              <label>
                Installed configuration
                <Select
                  name="site_configuration"
                  key={model.id}
                  defaultValue={
                    model.id === initial?.id && d.configuration ? configValue(d.configuration) : !editing && options.length === 1 ? configValue(options[0]) : ''
                  }
                >
                  <option value="">Not recorded</option>
                  {options.map((c) => (
                    <option key={configValue(c)} value={configValue(c)}>
                      {configLabel(c)}
                    </option>
                  ))}
                </Select>
              </label>
            )}
            <label>
              Fuel type
              <Select name="fuel_type" value={fuel} onChange={(e) => setFuel(e.target.value)}>
                <option value="">Unspecified</option>
                {[...new Set([...fuelOptions, ...(fuel ? [fuel] : [])])].map((k) => (
                  <option key={k} value={k}>
                    {fuels[k] || k}
                  </option>
                ))}
              </Select>
            </label>
            {!editing && model?.default_fuel_type && (
              <small className="model-default">Model default is {fuels[model.default_fuel_type] || model.default_fuel_type}. Changes apply only to this machine.</small>
            )}
            {editing && <InstallationPhoto x={x} model={model} />}
          </>
        )}
      </section>
      {!transfer && (
        <>
          {!editing && (
            <OptionalSection title="Installation photo (optional)">
              <InstallationPhoto x={x} model={model} />
            </OptionalSection>
          )}
          <OptionalSection editing={editing} title={editing ? 'Installation' : 'Installation details (optional)'}>
            {lifecycle && (
              <>
                {sites.length > 0 && (
                  <label>
                    Customer location
                    <Select
                      name="site_location_id"
                      value={site}
                      onChange={(e) => pickSite(e.target.value)}
                    >
                      <option value="">Other site</option>
                      {sites.map((s) => (
                        <option value={s.id} key={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>
                  </label>
                )}
                {site ? (
                  <input
                    type="hidden"
                    name="site_location"
                    value={sites.find((s) => s.id === site)?.name || d.location || ''}
                  />
                ) : (
                  <label>
                    Factory or site
                    <input
                      name="site_location"
                      defaultValue={d.location_id ? '' : d.location || ''}
                      maxLength={240}
                    />
                  </label>
                )}
                <label>
                  Lifecycle stage
                  <Select name="site_stage" defaultValue={d.stage || ''}>
                    <option value="">Not recorded</option>
                    {Object.entries(stageNames)
                      .filter(([k]) => editing || k !== 'DECOMMISSIONED')
                      .map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                  </Select>
                </label>
                <div className="pair">
                  <label>
                    Dispatch date
                    <DatePicker
                      name="site_dispatch_date"
                      type="date"
                      defaultValue={d.dispatch_date}
                    />
                  </label>
                  <label>
                    Installation date
                    <DatePicker
                      name="site_installation_date"
                      type="date"
                      defaultValue={d.installation_date}
                    />
                  </label>
                </div>
              </>
            )}
            <label>
              Commissioning date
              <DatePicker
                type="date"
                name="commissioning_date"
                defaultValue={x.commissioning_date?.slice(0, 10)}
              />
            </label>
            {editing && (
              <label>
                Machine access
                <Select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                  <option value="ACTIVE">Active</option>
                  <option value="DEACTIVATED">Inactive</option>
                </Select>
              </label>
            )}
            {status === 'DEACTIVATED' && x.status !== 'DEACTIVATED' && (
              <label className="grant">
                <input type="checkbox" required name="confirm_deactivation" />
                Deactivate, revoke access and keys, and stop sync
                {!model && ' (only access will change)'}
              </label>
            )}
          </OptionalSection>
          {lifecycle && (
            <OptionalSection editing={editing} title={editing ? 'Warranty and service' : 'Warranty and service (optional)'}>
              <div className="pair">
                <label>
                  Warranty starts
                  <DatePicker
                    type="date"
                    name="site_warranty_start"
                    defaultValue={d.warranty_start}
                  />
                </label>
                <label>
                  Warranty expires
                  <DatePicker type="date" name="site_warranty_end" defaultValue={d.warranty_end} />
                </label>
              </div>
              <label>
                Service contact
                <input
                  name="site_service_contact"
                  defaultValue={d.service_contact || ''}
                  maxLength={180}
                />
              </label>
              <label>
                Running hours (meter reading)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  name="site_running_hours"
                  defaultValue={d.running_hours ?? ''}
                />
              </label>
            </OptionalSection>
          )}
          {!editing ? (
            <div className="registration-monitor">
              <strong>Monitoring is off</strong>
              <small>Set up the connection in machine settings after registration.</small>
              <input type="hidden" name="corvina_profile_name" value={model?.specifications?.monitoring_profile || ''} />
            </div>
          ) : (
          <section>
            <h3>Monitoring</h3>
            <small>
              {x.telemetry_mode === 'LIVE'
                ? 'CORVINA monitoring is enabled. Changing the device or profile pauses sync.'
                : (telemetryMode === 'SIMULATED'
                    ? 'This workspace uses simulated readings. '
                    : '') +
                  'Save the connection, then check it in machine settings before enabling live readings.'}
            </small>
            {x.sync_enabled && (
              <label className="grant">
                <input type="checkbox" name="sync_enabled" defaultChecked />{' '}
                {x.telemetry_source === 'corvina'
                  ? 'Continue CORVINA sync'
                  : 'Continue simulated sync'}
              </label>
            )}
            <details
              onToggle={(e) => {
                if (e.currentTarget.open) show(true)
              }}
            >
              <summary>
                Controller and connection <ChevronDown />
              </summary>
              <div className="machine-connected">
                <div className="pair">
                  <label>
                    Controller model
                    <input
                      name="controller_type"
                      defaultValue={x.plc_details?.controller_type || ''}
                    />
                  </label>
                  <label>
                    Controller serial
                    <input
                      name="controller_serial"
                      defaultValue={x.plc_details?.controller_serial || ''}
                    />
                  </label>
                </div>
                {advanced && <Connections x={x} />}
                <ProfilePicker
                  key={model?.id || 'none'}
                  profiles={profiles}
                  modelId={model?.id}
                  name="corvina_profile_name"
                  current={
                    editing && model?.id === initial?.id ? x.corvina_profile_name : undefined
                  }
                  defaultProfile={
                    !editing || model?.id !== initial?.id
                      ? model?.specifications?.monitoring_profile
                      : undefined
                  }
                />
                <label>
                  Mark readings outdated after (seconds)
                  <input
                    type="number"
                    min="1"
                    name="stale_threshold_seconds"
                    defaultValue={x.stale_threshold_seconds ?? ''}
                  />
                </label>
              </div>
            </details>
          </section>
          )}
        </>
      )}
    </div>
  )
}
function configValue({ litres, count, arm }) {
  return JSON.stringify({ litres, count, arm })
}

export function MachineFacts({ title, rows }) {
  if (!rows.length) return null
  return (
    <section className="card installation-summary">
      <h3>{title}</h3>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
