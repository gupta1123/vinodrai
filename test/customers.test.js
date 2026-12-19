import test from 'node:test'
import assert from 'node:assert/strict'
import { customerInput, memberInput } from '../src/ui/accountInput.js'
const company = {
  company_name: 'Sample',
  contact_name: 'Owner',
  contact_phone: '+91 8888888888',
  contact_email: '',
}
test('customer-only setup excludes blank email and login details', () => {
  const saved = JSON.parse(
    JSON.stringify(
      customerInput({ ...company, setup: 'later', username: 'old', password: 'unused' }, false),
    ),
  )
  assert.deepEqual(saved, {
    company_name: 'Sample',
    contact_name: 'Owner',
    contact_phone: '+91 8888888888',
  })
})
test('pending administrator is distinct from company contact', () => {
  const saved = customerInput(
    {
      ...company,
      setup: 'link',
      admin_name: 'Manager',
      username: ' manager ',
      admin_phone: '12345678',
      password: 'unused',
    },
    false,
  )
  assert.equal(saved.admin.name, 'Manager')
  assert.equal(saved.admin.username, 'manager')
  assert.equal(saved.admin.pending, true)
  assert.equal(saved.admin.password, undefined)
  assert.equal(saved.contact_name, 'Owner')
})
test('editing can clear optional contact fields and retain inactive status', () => {
  assert.deepEqual(customerInput({ contact_email: '', is_active: false }, true), {
    contact_email: null,
    is_active: false,
  })
})
test('operator creation retains explicit access', () => {
  const grants = {
    permissions: [{ machine_id: 'm', allowed_modules: ['MANUALS'] }],
    future_modules: null,
    template: 'Custom',
  }
  const data = memberInput({
    name: ' User ',
    username: 'user1',
    setup: 'link',
    role: 'CLIENT_USER',
    access: JSON.stringify(grants),
  })
  assert.deepEqual(data, {
    name: 'User',
    username: 'user1',
    pending: true,
    role: 'CLIENT_USER',
    ...grants,
  })
})
