import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audience, applicable, modelFiles } from './library.js'
const machine = { id: 'one', modelName: 'A', customer: 'org', status: 'ACTIVE' }
const model = { code: 'A', id: '1' }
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
