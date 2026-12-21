import { configLabel, fuels, stageNames, warranty } from './machineRules.js'
import { duration, words } from './format.js'

// The generic detail renderers must never print storage links or credentials.
export function hiddenField(key, value) {
  return /password|secret|token|api_key|base64|(?:^|_)(?:url|uri|path)s?$/i.test(key) ||
    (typeof value === 'string' && /[?&](?:token|signature|x-amz-signature|x-goog-signature)=/i.test(value))
}

const populated = rows => rows.filter(([, v]) => v != null && v !== '')
const date = value => value && new Date(value.slice(0, 10) + 'T00:00:00Z')
  .toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' })

export function installationRows(machine, today) {
  const info = machine.installation || {}
  const status = warranty(info, today)
  return populated([
    ['Factory', info.location],
    ['Installed configuration', info.configuration?.litres != null ? configLabel(info.configuration) : null],
    ['Fuel type', fuels[machine.fuel_type] || words(machine.fuel_type)],
    ['Commissioned', date(machine.commissioning_date)],
    ['Warranty', info.warranty_end && [status, date(info.warranty_start), date(info.warranty_end)].filter(Boolean).join(' · ')],
    ['Stage', stageNames[info.stage]],
    ['Access', machine.status === 'DEACTIVATED' ? 'Inactive' : null],
    ['Dispatch date', date(info.dispatch_date)],
    ['Installed', date(info.installation_date)],
    ['Service contact', info.service_contact],
    ['Running hours', info.running_hours],
  ])
}

export function modelRows(model) {
  const spec = model.specifications || {}
  const configurations = (spec.configurations || []).filter(c => c?.litres != null)
  const min = model.typical_cycle_min_mins
  const max = model.typical_cycle_max_mins
  const cycle = min == null ? (max == null ? null : 'Up to ' + max)
    : max == null ? 'From ' + min : min === max ? min : min + '–' + max
  const load = spec.total_kw != null ? spec.total_kw + ' kW'
    : spec.load_hp != null ? spec.load_hp + ' HP' : null
  return populated([
    ['Tank capacity', model.capacity_litres != null ? model.capacity_litres.toLocaleString('en-IN') + ' L' : null],
    ['Mould configurations', configurations.length ? configurations.map(configLabel).join(' · ') : null],
    ['Moulds per cycle', configurations.length ? null : model.moulds_per_cycle],
    ['Electrical load', load],
    ['Typical cycle', cycle != null ? cycle + ' min' : null],
  ])
}

export function settingsRows(data) {
  const m = data.machine || data
  return populated([
    ['Monitoring mode', m.telemetry_mode && words(m.telemetry_mode)],
    ['Automatic sync', m.sync_enabled == null ? null : m.sync_enabled ? 'Enabled' : 'Disabled'],
    ['Sync status', m.sync_status && words(m.sync_status)],
    ['Outdated after', m.stale_threshold_seconds != null ? duration(m.stale_threshold_seconds) : null],
    ['Controller model', m.plc_details?.controller_type],
    ['Controller serial', m.plc_details?.controller_serial],
    ['Device ID', m.corvina_device_id],
    ['Monitoring profile', m.corvina_profile_name],
  ])
}
