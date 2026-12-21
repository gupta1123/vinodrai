import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audience, applicable, modelFiles, machineLabel, machineSearchKey } from './library.js'
test('machine search handles alternate model and serial formatting', () => {
  const key = machineSearchKey('ABC Plastics · EN 2000×2 · VR-123_456')
  for (const query of ['abc plastics', 'en2000x2', 'VR123456', '123-456']) {
    assert.ok(key.includes(machineSearchKey(query)))
  }
  assert.ok(!key.includes(machineSearchKey('VR123459')))
})
const machine = { id: 'one', modelName: 'A', customer: 'org', status: 'ACTIVE' }
const model = { code: 'A', id: '1' }
test('machine choices distinguish customers and serials for the same model', () => {
  const app = { customer: id => ({ name: id === 'org' ? 'ABC Plastics' : 'XYZ' }) }
  assert.equal(machineLabel({ ...machine, code: 'S1' }, app), 'ABC Plastics · A · S1')
  assert.equal(machineLabel({ ...machine, customer: 'other', code: 'S2' }, app), 'XYZ · A · S2')
})
const user = { tenant_id: 'org', role: 'CLIENT_USER', is_active: true }
const access = (u, m = machine, c = { active: true }) => audience({ ...user, ...u }, m, c)
test('preview respects company, user and machine access', () => {
  assert.equal(access({ role: 'CLIENT_ADMIN' }), 'full')
  assert.equal(access({ role: 'CLIENT_ADMIN', tenant_id: 'other' }), 'blocked')
  assert.equal(access({ is_active: false }), 'blocked')
  assert.equal(access({}, machine, { active: false }), 'blocked')
  assert.equal(
    access({ role: 'CLIENT_ADMIN' }, { ...machine, status: 'DEACTIVATED' }),
    'unassigned',
  )
  assert.equal(
    access({ permissions: [{ machine_id: 'two', allowed_modules: ['MANUALS'] }] }),
    'unassigned',
  )
  assert.equal(
    access({ permissions: [{ machine_id: 'one', allowed_modules: ['PRODUCTION'] }] }),
    'general',
  )
  assert.equal(
    access({ permissions: [{ machine_id: 'one', allowed_modules: ['MANUALS'] }] }),
    'full',
  )
})
test('resources include inherited content and exclude other machines', () => {
  const docs = [
    { is_general: true },
    { model: 'A' },
    { machine_id: 'one' },
    { machine_id: 'two' },
    { model: 'B' },
    { archived: true },
  ]
  assert.deepEqual(
    docs.filter((d) => applicable(d, machine)),
    docs.slice(0, 3),
  )
  assert.deepEqual(
    docs.filter((d) => applicable(d, null, model)),
    docs.slice(0, 2),
  )
  assert.equal(docs.filter((d) => applicable(d)).length, 6)
})
test('uploaded and linked catalogue files appear once per slot', () => {
  const files = modelFiles([
    {
      ...model,
      files: { manual: { url: 'https://example.org/upload' } },
      specifications: {
        manual_url: 'https://example.org/legacy',
        sheet_url: 'https://example.org/sheet',
      },
    },
  ])
  assert.deepEqual(
    files.map((f) => f.download_url),
    ['https://example.org/upload', 'https://example.org/sheet'],
  )
})

import { hasContact, missingManuals, publication } from './library.js'

test('coverage distinguishes a model manual from a specification sheet', () => {
  const b = { code: 'B' }
  assert.deepEqual(
    missingManuals(
      [model, b],
      [
        { model: 'A', slot: 'sheet' },
        { model: 'B', slot: 'manual' },
      ],
    ),
    [model],
  )
})
test('an overridden model PDF is no longer in published results on this machine', () => {
  const slots = new Set(['manual'])
  assert.equal(publication({ slot: 'manual', published: true }, slots), 'replaced')
  assert.equal(publication({ slot: 'sheet', published: true }, slots), 'published')
  assert.equal(publication({ replaces_slot: 'manual', published: true }, slots), 'published')
  assert.equal(publication({ published: false }, slots), 'draft')
  assert.equal(publication({ published: true, archived: true }, slots), 'archived')
})
test('empty contact records get an explicit fallback', () => {
  for (const info of [undefined, {}, { company_name: 'Name', phone: ' ', email: null }])
    assert.equal(hasContact(info), false)
  assert.equal(hasContact({ mobile: '123' }), true)
})
