import test from 'node:test'
import assert from 'node:assert/strict'
import { machinePayload, warranty, registerable } from './machineRules.js'
const models = [{ id: 'm', catalogued: true, code: 'EN-1000' }]
const input = {
  model_id: 'm',
  serial_number: ' 1 ',
  tenant_id: 't',
  site_stage: 'INSTALLED',
  site_running_hours: 0,
  site_configuration: '{"litres":1000}',
}
test('register only selected production models and preserve zero hours', () => {
  assert.equal(registerable({ ...models[0], code: 'QA-12' }), false)
  assert.throws(() => machinePayload({ ...input, model_id: '' }, {}, models), /catalogue/)
  const saved = machinePayload(input, {}, models)
  assert.equal(saved.serial_number, '1')
  assert.equal(saved.model, 'EN-1000')
  assert.equal(saved.sync_enabled, false)
  assert.deepEqual(saved.installation, {
    stage: 'INSTALLED',
    running_hours: 0,
    configuration: { litres: 1000 },
  })
})
test('a transfer requires confirmation and never carries edits', () => {
  const x = { id: '1', customer: 'old', updated_at: 'v' }
  assert.throws(() => machinePayload(input, x, models), /transfer/)
  assert.deepEqual(machinePayload({ ...input, confirm_transfer: true }, x, models), {
    tenant_id: 't',
    confirm_transfer: true,
    expected_updated_at: 'v',
  })
})
test('installation timeline, deactivation and warranty boundaries', () => {
  assert.throws(
    () => machinePayload({ ...input, site_stage: 'COMMISSIONED' }, {}, models),
    /commissioning/,
  )
  assert.throws(
    () => machinePayload({ ...input, status: 'DEACTIVATED' }, { id: '1', customer: 't' }, models),
    /deactivation/,
  )
  assert.equal(warranty({ warranty_end: '2026-02-10' }, '2026-02-10'), 'Expires soon')
  assert.equal(warranty({ warranty_end: '2026-02-10' }, '2026-02-11'), 'Expired')
})
