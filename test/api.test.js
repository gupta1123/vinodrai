import test from 'node:test'
import assert from 'node:assert/strict'
import { buyerPayload, login, api, workspace, list } from '../src/api.js'

test('Phase 1 authentication, refresh rotation, pagination and access scope', async (t) => {
  const storage = new Map()
  globalThis.sessionStorage = {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
  }
  const original = globalThis.fetch
  t.after(() => {
    globalThis.fetch = original
    delete globalThis.sessionStorage
  })
  let refresh = 0
  const json = (body, status = 200) => Response.json(body, { status })
  globalThis.fetch = async (url, opts) => {
    assert.ok(url.startsWith('/api/v1/'))
    if (url.endsWith('auth/login')) {
      assert.deepEqual(JSON.parse(opts.body), { username: 'operator1', password: 'fixture' })
      return json({ access_token: 'expired', refresh_token: 'first' })
    }
    if (url.endsWith('auth/refresh')) {
      refresh++
      assert.equal(JSON.parse(opts.body).refresh_token, 'first')
      return json({ access_token: 'fresh', refresh_token: 'second' })
    }
    if (opts.headers.Authorization === 'Bearer expired') return json({}, 401)
    assert.equal(opts.headers.Authorization, 'Bearer fresh')
    if (url.endsWith('auth/me')) return json({ user: { role: 'CLIENT_USER' } })
    if (url.endsWith('/machines'))
      return json({ data: [{ id: 'm1', serial_number: 'V1', model: 'EN 2000' }] })
    if (url.includes('events?'))
      return json({
        data: [{ id: new URL('http://localhost' + url).searchParams.get('page') }],
        pagination: { total_pages: 2 },
      })
    if (opts.method === 'DELETE') return new Response(null, { status: 204 })
    throw Error('Unexpected route ' + url)
  }
  await login({ username: ' operator1 ', password: 'fixture' })
  const [db, events] = await Promise.all([workspace(), list('admin/events')])
  assert.equal(refresh, 1)
  assert.equal(db.admin, false)
  assert.equal(db.machines[0].code, 'V1')
  assert.deepEqual(events, [{ id: '1' }, { id: '2' }])
  assert.equal(await api('admin/documents/1', undefined, 'DELETE'), null)
})

test('email login sends only email and the unmodified password', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(url, '/api/v1/auth/login')
    assert.deepEqual(JSON.parse(opts.body), { email: 'user@example.com', password: ' fixture ' })
    return Response.json({ message: 'Fixture rejection' }, { status: 401 })
  })
  await assert.rejects(login({ username: ' user@example.com ', password: ' fixture ' }), /Fixture rejection/)
})

test('buyer login is independent of optional company email', () => {
  const fields = {
    company_name: 'Company',
    contact_name: 'Contact',
    admin_name: 'Operator',
    username: ' operator1 ',
    password: '12345678',
  }
  const payload = buyerPayload({ ...fields, contact_email: '' })
  assert.deepEqual(payload, {
    company_name: 'Company',
    contact_name: 'Contact',
    admin: { name: 'Operator', username: 'operator1', password: '12345678' },
  })
  const withEmail = buyerPayload({ ...fields, contact_email: 'info@example.com' })
  assert.equal(withEmail.contact_email, 'info@example.com')
  assert.deepEqual(withEmail.admin, payload.admin)
})

test('duplicate registration explains how to find the machine without exposing SQL', async (t) => {
  globalThis.sessionStorage = { getItem: () => JSON.stringify({access_token:'fixture'}) }
  t.after(() => { delete globalThis.sessionStorage })
  t.mock.method(globalThis,'fetch',async () => Response.json({
    error:'SERIAL_EXISTS',message:'duplicate key value violates unique constraint "machines_serial_number_key"'
  },{status:409}))
  await assert.rejects(api('admin/machines',{serial_number:'QA'}),{
    status:409,message:'This serial number is already registered. Search Machines for the existing record.'
  })
})
