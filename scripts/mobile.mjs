import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 5189 } })

const base = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu'] })
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  serviceWorkers: 'block',
})
p.setDefaultTimeout(25000)
const failures = new Set()
p.on('pageerror', (e) => failures.add(e.message))
const user = { role: 'SUPER_ADMIN', name: 'Administrator', username: 'operator1' }
const buyer = {
  id: 'b',
  company_name: 'Evergreen Rotational Moulding Industries',
  contact_name: 'Customer Representative',
  contact_phone: '+91 00000 00000',
  contact_email: 'customerrepresentative@example.com',
  is_active: true,
}
const machine = {
  id: 'm',
  serial_number: 'VND-2026-0000104123',
  model: 'EN 2000',
  tenant_id: 'b',
  sync_enabled: true,
  online: true,
  run_state: 'RUNNING',
  nickname: 'West production line',
}
const item = {
  id: 'record',
  machine_id: 'm',
  title: 'Annual equipment maintenance and troubleshooting',
  doc_type: 'MANUAL',
  has_file: true,
  record_type: 'DUE',
  planned_recipe_name: 'Tank 2500',
  plan_date: '2026-12-19',
  planned_quantity: 10,
}
const data = { data: [item], pagination: { page: 1, total_pages: 1 } }
const fixtures = {
  'auth/login': { access_token: 'test', refresh_token: 'fixture' },
  'auth/me': { user },
  'admin/buyers/b': buyer,
  'admin/buyers': { data: [buyer] },
  'admin/machines': { data: [machine] },
  'admin/machines/m': machine,
  'admin/machine-models': { data: [{ id: 'p', series: 'EN', model: 'EN 2000' }] },
  'client/users': {
    data: [
      { id: 'u', role: 'CLIENT_USER', username: 'operator123', name: 'Customer Representative' },
    ],
  },
  'client/users/u': { permissions: [{ machine_id: 'm', allowed_modules: ['ENERGY'] }] },
  'machines/m': { machine, snapshot: { oven_temp_c: 230, cycle_count: 34, kwh: null } },
  machines: { data: [machine] },
  'admin/fleet/overview': { online: 13, machines: 25 },
  'admin/support-contact': { email: buyer.contact_email, company_name: buyer.company_name },
  'admin/corvina/connections': {
    data: [{ name: 'Example organisation', id: 'connection', org_id: 'example-organisation' }],
  },
  'admin/tag-mappings': {
    data: [{ id: 'mapping', raw_tag_key: 'OvenTemperature', canonical_field: 'oven_temp_c' }],
  },
}
await p.route('**/api/v1/**', (r) =>
  r.fulfill({ json: fixtures[r.request().url().split('v1/')[1].split('?')[0]] || data }),
)
const tap = (name) => p.getByRole('button', { name, exact: true }).first().tap()
const go = async (path) => {
  await p.goto(base + path, { waitUntil: 'domcontentloaded' })
  await p.locator('h1').waitFor()
}
const shot = async (name) => {
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [1280, 850],
]
let checks = 0
async function check(path) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
    const issues = await p.evaluate(() => {
      const result = []
      const els = [
        document.documentElement,
        ...document.querySelectorAll(
          'main,.card,.fields,.tools,.detail-nav,.bar,.buttons,.create,dialog,fieldset,.editor,.item,.values,.login,.login form,aside,.tabs',
        ),
      ]
      for (const el of els)
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          result.push([el.className || el.tagName, el.scrollWidth - el.clientWidth])
      return result
    })
    if (issues.length) failures.add(path + ' ' + width + ' ' + JSON.stringify(issues))
    if (width === 390) await shot(path.replaceAll('/', '-').replace('?tab=', '-'))
    checks++
  }
  await p.setViewportSize({ width: 390, height: 844 })
}
const sections = [
  'overview',
  'production',
  'recipes',
  'planning',
  'maintenance',
  'energy',
  'breakdowns',
  'support',
  'exports',
  'events',
  'audit-logs',
  'documents',
  'settings',
]
const paths = [
  'customers',
  'machines',
  'customers/b',
  'customers/b?tab=users',
  'catalogue',
  'fleet',
  'events',
  'documents',
  'contact',
  'connections',
  'mappings',
  'account',
  'customers/new',
  'machines/new',
  'users/new?tenant_id=b',
  'maintenance/new?machine_id=m',
  'planning/new?machine_id=m',
  'connections/new',
  'mappings/new',
  'documents/new',
  ...sections.map((k) => 'machines/m?tab=' + k),
]
try {
  await go('login')
  await check('login')
  await p.locator('[name=username]').fill(user.username)
  await p.locator('[name=password]').fill('fixture')
  await tap('Sign in')
  await p.locator('.directory').waitFor()
  for (const path of paths) {
    console.log(path)
    await go(path)
    assert.equal(new URL(p.url()).pathname, '/' + path.split('?')[0])
    if (path === 'customers/new') await tap('Generate')
    await check(path)
  }
  console.log('Page checks', checks, [...failures].slice(0, 12))
  await tap('Dark mode')
  await tap('Open menu')
  await p.locator('aside').waitFor()
  await shot('nav')
  await p.locator('.find').tap()
  await p.locator('dialog input').fill('VND')
  await p.locator('dialog a').first().tap()
  for (const key of [...sections, 'energy']) {
    await p.getByLabel('Machine section').selectOption(key)
    await p.waitForURL((url) => (url.searchParams.get('tab') || 'overview') === key)
  }
  await p.locator('.machine-content select').first().waitFor()
  await tap('Edit machine')
  await p.locator('dialog').waitFor()
  await check('edit-machine')
  await tap('Cancel')
  await go('customers/b?tab=users')
  await tap('Access')
  await p.locator('fieldset').waitFor()
  await check('access')
  await tap('Cancel')
  for (const role of ['CLIENT_ADMIN', 'CLIENT_USER']) {
    user.role = role
    fixtures['auth/me'].permissions = [{ machine_id: 'm', allowed_modules: ['ENERGY'] }]
    for (const route of [
      'machines',
      'account',
      'machines/m?tab=energy',
      ...(role === 'CLIENT_ADMIN' ? ['users/new'] : []),
    ]) {
      await go(route)
      assert.equal(new URL(p.url()).pathname, '/' + route.split('?')[0])
      await check(role + '-' + route)
    }
  }
  console.log('Total checks', checks)
  assert.deepEqual([...failures], [])
} finally {
  await browser.close()
  await new Promise((done) => server.httpServer.close(done))
}
