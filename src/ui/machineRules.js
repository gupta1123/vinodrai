export const isTestModel = (m) =>
  /^(QA|TEST|DEMO)([-_ ]|$)/i.test(m.code) || /^TEST ONLY\b/i.test(m.name)
export const registerable = (m) => m?.catalogued && !isTestModel(m)
export const stageNames = {
  MANUFACTURED: 'Manufactured',
  READY: 'Ready for dispatch',
  DISPATCHED: 'Dispatched',
  INSTALLED: 'Installed',
  COMMISSIONED: 'Commissioned',
  OPERATIONAL: 'Operational',
  DECOMMISSIONED: 'Decommissioned',
}
export const fuels = {
  DIESEL: 'Diesel',
  GAS_LPG: 'LPG',
  NATURAL_GAS: 'Natural gas',
  ELECTRICITY: 'Electricity',
}
export function configLabel(c) {
  return [
    c.count && c.count + ' ×',
    c.litres.toLocaleString('en-IN') + ' L',
    c.arm && '· ' + c.arm + ' arm',
  ]
    .filter(Boolean)
    .join(' ')
}
export function warranty(d, today) {
  if (!d?.warranty_end) return ''
  if (d.warranty_end < today) return 'Expired'
  if (d.warranty_start > today) return 'Upcoming'
  return (Date.parse(d.warranty_end) - Date.parse(today)) / 86400000 <= 30
    ? 'Expires soon'
    : 'In warranty'
}
export function machinePayload(input, x, models) {
  const data = { ...input }
  if (x.id && data.tenant_id !== x.customer) {
    if (!data.confirm_transfer) throw Error('Confirm the customer transfer.')
    return { tenant_id: data.tenant_id, confirm_transfer: true, expected_updated_at: x.updated_at }
  }
  const model = models.find((m) => m.id === data.model_id && registerable(m))
  if (
    !model &&
    x.id &&
    !registerable(models.find((m) => m.id === x.model_id)) &&
    x.status === 'ACTIVE' &&
    data.status === 'DEACTIVATED' &&
    data.confirm_deactivation
  )
    return { status: 'DEACTIVATED', confirm_deactivation: true }
  if (!model) throw Error('Select a model from the catalogue suggestions.')
  data.model = model.code
  data.serial_number = data.serial_number.trim()
  if (!data.serial_number) throw Error('Enter the serial number on the machine.')
  const details = {}
  for (const k of Object.keys(data)) {
    if (k.startsWith('site_')) {
      const v = typeof data[k] === 'string' ? data[k].trim() : data[k]
      if (v != null && v !== '')
        details[k.slice(5)] = k === 'site_configuration' ? JSON.parse(v) : v
      delete data[k]
    }
  }
  if (input.site_stage !== undefined) {
    const dates = [
      details.dispatch_date,
      details.installation_date,
      data.commissioning_date,
    ].filter(Boolean)
    if (dates.some((v, i) => i && v < dates[i - 1]))
      throw Error('Check the order of dispatch, installation and commissioning dates.')
    if (details.warranty_end && details.warranty_end < details.warranty_start)
      throw Error('Warranty expiry cannot precede the start date.')
    if (['COMMISSIONED', 'OPERATIONAL'].includes(details.stage) && !data.commissioning_date)
      throw Error('Enter the commissioning date for this stage.')
    if (details.stage === 'DECOMMISSIONED' && data.status !== 'DEACTIVATED')
      throw Error('Deactivate this machine before marking it decommissioned.')
    if (JSON.stringify(details) !== JSON.stringify(x.installation || {}))
      data.installation = details
  }
  if (data.controller_type !== undefined) {
    const plc = { ...x.plc_details }
    for (const k of ['controller_type', 'controller_serial']) {
      if (data[k]?.trim()) plc[k] = data[k].trim()
      else delete plc[k]
      delete data[k]
    }
    if (JSON.stringify(plc) !== JSON.stringify(x.plc_details || {}))
      data.plc_details = Object.keys(plc).length ? JSON.stringify(plc) : ''
  }
  if (!x.id) {
    for (const key of Object.keys(data)) if (data[key] === '' || data[key] == null) delete data[key]
    if (data.plc_details) data.plc_details = JSON.parse(data.plc_details)
    data.sync_enabled = false
  } else {
    if (data.status === 'DEACTIVATED' && x.status !== 'DEACTIVATED' && !data.confirm_deactivation)
      throw Error('Confirm deactivation to continue.')
  }
  return data
}
