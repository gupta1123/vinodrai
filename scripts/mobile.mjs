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
  active_breakdown_count: 1,
  overdue_maintenance_count: 2,
  last_seen_at: '2026-12-19T10:00:00Z',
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
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const event = {
  id: 'event',
  machine_id: 'm',
  active_at: '2026-12-19T09:00:00Z',
  event_type: 'BREAKDOWN',
  description: 'Test interlock',
  state: 'ACTIVE',
  severity: 'CRITICAL',
  fault_code: 'E-003',
  raw_payload_json: { key: 'X'.repeat(300) },
  downtime_sec: 1080,
}
const fixtures = {
  'admin/events': {
    data: [
      event,
      {
        ...event,
        id: 'other',
        machine_id: 'deleted',
        description: null,
        event_type: 'STOP',
        fault_code: null,
      },
    ],
  },
  'machines/m/breakdowns': { active_count: 1, total_downtime_sec: 1080, data: [event] },
  'machines/m/support': {
    contact: { company_name: 'Test service team', email: 'support@example.com' },
    documents: [
      {
        id: 'doc',
        doc_type: 'FAQ',
        title: 'Correcting a mould fault',
        fault_code: 'E-003',
        steps: ['Read the manual.'],
      },
    ],
  },
  'machines/m/production': {
    summary: { total_production_count: 4 },
    data: [
      { cycle_started_at: '2026-12-18T10:00:00Z', production_count: 1 },
      { cycle_started_at: '2026-12-18T11:00:00Z', production_count: 3 },
    ],
  },
  'machines/m/energy': {
    summary: { electricity: 1 },
    series: [
      { bucket: '2026-12-18', value: 0, unit: 'kWh', meter_type: 'ELECTRICITY' },
      { bucket: '2026-12-19', value: 1, unit: 'kWh', meter_type: 'ELECTRICITY' },
    ],
  },
  'auth/login': { access_token: 'test', refresh_token: 'fixture' },
  'auth/me': { user },
  'admin/buyers/b': buyer,
  'admin/buyers': { data: [buyer] },
  'admin/machines': { data: [machine] },
  'admin/machines/m': machine,
  'admin/machine-models': {
    file_uploads: true,
    profiles: [{ model_id: null, profile_name: 'Shared oven' }],
    series: ['EN', 'CS', 'VI-3', 'Duroline'].map((name) => ({ id: name, name, template: name })),
    data: [
      {
        id: 'p',
        series: 'EN',
        model_code: 'EN 2000',
        display_name: 'EN 2000',
        capacity_litres: 2000,
        moulds_per_cycle: 1,
        typical_cycle_min_mins: 35,
        typical_cycle_max_mins: 60,
      },
      {
        id: 'cs',
        series: 'CS',
        model_code: 'CS 5000',
        display_name: 'CS 5000 (Clamshell)',
        capacity_litres: 5000,
        moulds_per_cycle: 1,
        typical_cycle_min_mins: 60,
        typical_cycle_max_mins: 110,
      },
      {
        id: 'vi',
        series: 'VI-3',
        model_code: 'VI 3 3000',
        display_name: 'VI 3 3000 (3-Arm)',
        capacity_litres: 3000,
        moulds_per_cycle: 1,
        typical_cycle_min_mins: 45,
        typical_cycle_max_mins: 75,
      },
    ],
  },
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
let registered, savedFiles
function storeAttachments(model) {
  savedFiles = model.files
  model.files = Object.fromEntries(
    Object.entries(savedFiles || {})
      .filter(([, file]) => file)
      .map(([k, file]) => [
        k,
        {
          name: file.name,
          url: k === 'photo' ? '/EN-1000.png' : 'https://example.test/' + file.name,
        },
      ]),
  )
}
let editedFiles
await p.route('**/api/v1/**', (r) => {
  const req = r.request(),
    path = req.url().split('v1/')[1].split('?')[0]
  const catalogue = fixtures['admin/machine-models'].data
  if (path === 'admin/machine-models' && req.method() === 'POST') {
    const model = { id: 'new-model', updated_at: '2026-12-01T00:00:00Z', ...req.postDataJSON() }
    storeAttachments(model)
    fixtures['admin/machine-models'].series.push({
      name: model.series,
      id: model.series,
      template: model.series,
    })
    catalogue.push(model)
    return r.fulfill({ status: 201, json: model })
  }
  if (path === 'admin/machine-models/new-model' && req.method() === 'PUT') {
    const model = catalogue.find((m) => m.id === 'new-model')
    const { files, ...fields } = req.postDataJSON()
    editedFiles = files
    Object.assign(model, fields)
    for (const [key, value] of Object.entries(files || {})) if (!value) delete model.files[key]
    return r.fulfill({ json: model })
  }
  if (path === 'admin/machines' && req.method() === 'POST') registered = req.postDataJSON()
  return r.fulfill({ json: fixtures[path] || data })
})
const tap = (name) => p.getByRole('button', { name, exact: true }).first().tap()
const go = async (path) => {
  await p.goto(base + path, { waitUntil: 'domcontentloaded' })
  await p.locator('h1').waitFor()
  if (path !== 'login') {
    assert.equal(await p.locator('header.bar h1').count(), 1, path)
    assert.equal(await p.locator('.page h1').count(), 0, path)
  }
}
const shot = async (name) => {
  if (process.env.SHOTS)
    await p.screenshot({
      animations: 'disabled',
      path: process.env.SHOTS + '/' + name.replaceAll('?', '-') + '.png',
    })
}
const sizes = [
  [320, 568],
  [375, 667],
  [390, 844],
  [430, 932],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1280, 850],
  [1440, 900],
  [1920, 1080],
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
    if (path === 'maintenance') {
      const link = p.getByRole('link', { name: 'View maintenance' }).first()
      await link.waitFor()
      const oneLine = (el) => {
        const range = document.createRange()
        range.selectNodeContents(el.firstChild)
        return range.getClientRects().length === 1 && el.scrollWidth <= el.clientWidth + 1
      }
      assert.ok(await link.evaluate(oneLine), 'Maintenance link at ' + width)
      if (width > 760) {
        const header = p.getByRole('columnheader', { name: 'Service records' })
        assert.ok(await header.evaluate(oneLine), 'Service records header at ' + width)
      }
    }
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
  'catalogue/new',
  'fleet',
  'maintenance',
  'settings',
  'breakdowns',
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
  await p.waitForURL('**/fleet')
  await p.setViewportSize({ width: 1280, height: 850 })
  await go('events')
  const from = p.locator('#log-filters .sc-date').first()
  await from.click()
  await p.locator('.rdp-day_button').first().waitFor()
  await shot('calendar')
  await p.locator('.sc-time input').fill('14:35')
  await p.locator('.rdp-day:not(.rdp-outside) button').nth(8).click()
  await tap('Done')
  assert.match(await from.innerText(), /14:35/)
  await from.click()
  await tap('Clear')
  assert.match(await from.innerText(), /Pick/)
  const status = p.getByRole('combobox', { name: 'All statuses' })
  await status.click()
  await p.getByRole('option', { name: 'Active only' }).waitFor()
  await shot('status')
  await p.keyboard.press('ArrowDown')
  await p.locator('.sc-item[data-value=true]:focus').waitFor()
  await p.keyboard.press('Enter')
  await p.locator('.sc-list').waitFor({ state: 'hidden' })
  assert.equal(await status.innerText(), 'Active only')
  await go('machines/new')
  assert.equal(
    await p
      .locator('form.editor')
      .evaluate((form) =>
        form
          .querySelector('[name=tenant_id]')
          .parentElement.querySelector('select')
          .checkValidity(),
      ),
    false,
  )
  await p.locator('form.editor .sc-trigger').first().click()
  await p.locator('.sc-item[data-value=b]').click()
  assert.equal(
    await p.locator('form.editor').evaluate((form) => new FormData(form).get('tenant_id')),
    'b',
  )
  const model = p.locator('input[name=model]')
  await model.fill('EN')
  await p.locator('.sc-models [role=option]').first().click()
  assert.equal(await model.inputValue(), 'EN 2000')
  await model.fill('Custom model')
  assert.equal(await model.inputValue(), 'Custom model')
  await go('machines/m')
  await p.locator('.detail-nav > button').click()
  await p.getByRole('menuitem', { name: 'Exports' }).click()
  await p.waitForURL('**/machines/m?tab=exports')
  await go('planning/new?machine_id=m')
  await p.locator('.sc-date').click()
  await p.locator('.rdp-day:not(.rdp-outside) button').nth(8).click()
  await p.locator('.sc-calendar').waitFor({ state: 'hidden' })
  assert.match(await p.locator('.sc-field').inputValue(), /-09$/)
  const quantity = p.locator('[name=planned_quantity]')
  const planWrites = []
  const trackPlan = (req) => {
    if (req.method() === 'POST' && req.url().endsWith('/admin/machines/m/planning'))
      planWrites.push(req.postDataJSON())
  }
  p.on('request', trackPlan)
  await p.locator('[name=planned_recipe_name]').fill('Tank')
  for (const bad of ['-5', '1.5', '']) {
    await quantity.fill(bad)
    await p.getByRole('button', { name: 'Create plan' }).click()
    await p.locator('#quantity-error').waitFor()
    assert.equal(await quantity.evaluate((input) => input.validity.valid), false)
  }
  assert.equal(planWrites.length, 0)
  await quantity.fill('10')
  await p.locator('#quantity-error').waitFor({ state: 'hidden' })
  await p.getByRole('button', { name: 'Create plan' }).click()
  await p.waitForURL((url) => url.pathname !== '/planning/new')
  p.off('request', trackPlan)
  assert.deepEqual(planWrites.map((body) => body.planned_quantity), [10])
  await go('maintenance/new?machine_id=m')
  await p.locator('.sc-date').click()
  await tap('Today')
  await p.locator('.sc-time input').fill('11:30')
  await tap('Done')
  assert.match(await p.locator('.sc-field').inputValue(), /T11:30$/)
  console.log('Picker interactions passed')
  await go('catalogue')
  await shot('model-directory')
  await tap('Manage series')
  await p.getByRole('button', { name: 'Rename EN' }).waitFor()
  assert.equal(await p.getByRole('button', { name: 'Delete EN' }).isDisabled(), true)
  await p.keyboard.press('Escape')
  await go('catalogue/new')
  await p.getByRole('combobox', { name: 'Series' }).click()
  await p.getByRole('option', { name: 'Duroline', exact: true }).click()
  const expand = (title) => p.locator('summary').filter({ hasText: title }).first().click()
  await shot('duroline-overview')
  await expand('Machine configuration')
  await p.locator('input[name=spider_mm]').waitFor()
  await check('Duroline configuration')
  await p.setViewportSize({ width: 1280, height: 850 })
  assert.equal(await p.locator('input[name=litres_0]').count(), 0)
  await shot('duroline-entry')
  await tap('Cancel')
  await go('catalogue')
  await tap('Add model')
  await p.getByRole('combobox', { name: 'Series' }).click()
  await p.getByRole('option', { name: 'Add new series' }).click()
  const field = (name) => p.locator('input[name="' + name + '"]')
  await field('series').fill('TEST')
  const pdf = {
    name: 'manual.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 test'),
  }
  await field('asset_photo').setInputFiles(pdf)
  await p.getByText(/Choose a JPG/).waitFor()
  await field('asset_photo').setInputFiles('public/EN-1000.png')
  await field('asset_manual').setInputFiles(pdf)
  await field('asset_sheet').setInputFiles({ ...pdf, name: 'spec.pdf' })
  await p.locator('.profile-picker .sc-trigger').click()
  await p.getByRole('option', { name: 'Shared oven' }).click()
  await p.locator('.model-files').scrollIntoViewIfNeeded()
  await shot('catalogue-files')
  await expand('Production')
  await expand('Mould configurations')
  await expand('Heating & fuel')
  await p.locator('.model-form .sc-trigger').filter({ hasText: 'Typical duration' }).click()
  await p.getByRole('option', { name: 'Range', exact: true }).click()
  await field('model_code').fill('en 2000')
  await p.getByText('This model code is already in use.').waitFor()
  await field('model_code').fill('EN 1200')
  await field('display_name').fill('Test model 1200')
  await field('litres_0').fill('1200')
  await field('count_0').fill('2')
  await tap('Add configuration')
  await field('litres_1').fill('600')
  await field('count_1').fill('4')
  await field('fuel_GAS_LPG').check()
  await field('fuel_NATURAL_GAS').check()
  await check('Model ratings')
  await p.setViewportSize({ width: 1280, height: 850 })
  await field('typical_cycle_min_mins').fill('45')
  await field('typical_cycle_max_mins').fill('30')
  await tap('Create model')
  await p.getByText(/Maximum cycle must/).waitFor()
  await field('typical_cycle_min_mins').fill('20')
  await p.locator('.model-form .sc-trigger').last().click()
  await p.locator('.sc-item[data-value=GAS_LPG]').click()
  assert.equal(await p.getByText(/Maximum cycle must/).count(), 0)
  await shot('model-entry')
  await tap('Create model')
  await p.locator('dialog .model-preview').waitFor()
  await shot('model-saved')
  assert.equal(savedFiles.photo.content_type, 'image/png')
  assert.ok(savedFiles.manual.file_base64)
  assert.equal(savedFiles.sheet.name, 'spec.pdf')
  assert.equal(await p.locator('.model-downloads a').count(), 2)
  await p.locator('dialog .model-preview img').first().waitFor()
  assert.equal(fixtures['admin/machine-models'].data.at(-1).max_oven_temp_c, null)
  assert.equal(fixtures['admin/machine-models'].data.at(-1).specifications.configurations.length, 2)
  await tap('Edit model')
  await tap('Remove operating manual')
  await field('asset_sheet').setInputFiles({ ...pdf, name: 'revised.pdf' })
  await expand('Mould configurations')
  await field('litres_0').fill('1250')
  await tap('Save changes')
  await p
    .getByText(/1,250 L/)
    .first()
    .waitFor()
  assert.equal(editedFiles.manual, null)
  assert.equal(editedFiles.sheet.name, 'revised.pdf')
  assert.equal(editedFiles.photo, undefined)
  await p.locator('.model-title').filter({ hasText: 'Test model 1200' }).click()
  await p.locator('dialog').getByRole('button', { name: 'Add machine' }).click()
  await field('serial_number').waitFor()
  assert.equal(await field('model').inputValue(), 'EN 1200')
  await p.getByText('Installation photo (optional)').click()
  await p.getByText('Using model photo').waitFor()
  await field('asset_photo').setInputFiles('public/CS-5000.png')
  await tap('Remove machine photo')
  await p.getByText('Using model photo').waitFor()
  await field('asset_photo').setInputFiles('public/CS-5000.png')
  assert.equal(await field('fuel_type').inputValue(), 'GAS_LPG')
  await p.locator('form.editor .sc-trigger').first().click()
  await p.locator('.sc-item[data-value=b]').click()
  await field('serial_number').fill('DEMO-001')
  await tap('Register machine')
  await p.waitForURL(/catalogue/)
  assert.equal(registered.model_id, 'new-model')
  assert.equal(registered.corvina_profile_name, 'Shared oven')
  assert.equal(registered.photo.name, 'CS-5000.png')
  await go('catalogue')
  await tap('Actions for EN 1200')
  await p.getByRole('menuitem', { name: 'Duplicate model' }).click()
  await field('model_code').waitFor()
  assert.equal(await field('model_code').inputValue(), '')
  assert.equal(await field('litres_0').inputValue(), '1250')
  assert.equal(await field('litres_1').inputValue(), '600')
  assert.equal(await field('default_fuel_type').inputValue(), 'GAS_LPG')
  await tap('Cancel')
  await p.waitForURL('**/catalogue')
  console.log('Model registration passed')
  const originalModels = fixtures['admin/machine-models'].data
  fixtures['admin/machine-models'].data = Array.from({ length: 61 }, (_, i) => ({
    id: 'p' + i,
    series: 'EN',
    model_code: 'EN ' + (i + 1),
    display_name: 'EN ' + (i + 1),
    specifications: { configurations: [{ litres: 1000, count: 1 }] },
  }))
  await go('catalogue')
  const nextPage = p.getByRole('button', { name: 'Next page', exact: true })
  await nextPage.waitFor()
  const visibleCount = () => p.locator('.model-title').count()
  const count = await visibleCount()
  assert.ok(count > 1 && count < 61)
  const box = await p.locator('.results-nav').boundingBox()
  assert.ok(box.y + box.height <= 850)
  await tap('Next page')
  await p.waitForFunction(
    (n) => document.querySelector('.model-title')?.textContent === 'EN ' + (n + 1),
    count,
  )
  await p.setViewportSize({ width: 1280, height: 610 })
  await p.waitForFunction((n) => document.querySelectorAll('.model-title').length < n, count)
  await tap('Previous page')
  await p.waitForFunction(
    (n) => [...document.querySelectorAll('.model-title')].at(-1)?.textContent === 'EN ' + n,
    count,
  )
  await tap('Next page')
  await p.getByPlaceholder('Search model name or code').fill('EN 61')
  await p.getByText('EN 61', { exact: true }).waitFor()
  assert.equal(await nextPage.count(), 0)
  fixtures['admin/machine-models'].data = originalModels
  await p.setViewportSize({ width: 1280, height: 850 })
  const logs = Array.from({ length: 67 }, (_, i) => ({
    ...event,
    id: 'row' + i,
    description: 'Reading ' + i,
  }))
  const batches = []
  const route = '**/api/v1/admin/events?**'
  await p.route(route, (r) => {
    const params = new URL(r.request().url()).searchParams
    const page = Number(params.get('page')),
      size = Number(params.get('page_size'))
    batches.push(page)
    return r.fulfill({
      json: {
        data: logs.slice((page - 1) * size, page * size),
        pagination: { page, page_size: size, total: logs.length },
      },
    })
  })
  await go('events')
  await nextPage.waitFor()
  const seen = []
  while (seen.length < logs.length) {
    await p.waitForFunction(
      (n) =>
        document.querySelector('.event-open b')?.textContent === 'Reading ' + n &&
        !document.querySelector('.results-nav[aria-busy=true]'),
      seen.length,
    )
    const titles = await p.locator('.event-open b').allTextContents()
    assert.ok(titles.length)
    seen.push(...titles)
    if (seen.length < logs.length) await tap('Next page')
  }
  assert.deepEqual(
    seen,
    logs.map((r) => r.description),
  )
  assert.deepEqual(batches, [1, 2])
  assert.equal(await nextPage.isDisabled(), true)
  await p.unroute(route)
  console.log('Responsive pagination passed')
  for (const path of paths) {
    console.log(path)
    await go(path)
    assert.equal(new URL(p.url()).pathname, '/' + path.split('?')[0])
    if (path === 'customers/new') await tap('Generate')
    await check(path)
  }
  await p.setViewportSize({ width: 1280, height: 850 })
  await go('customers')
  await tap('Actions for ' + buyer.company_name)
  await p.getByRole('menuitem', { name: 'Edit customer' }).waitFor()
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.sc-popup').count(), 0)
  await tap('Actions for ' + buyer.company_name)
  await p.getByRole('menuitem', { name: 'Edit customer' }).tap()
  await p.locator('dialog input[name=company_name]').fill('Unsaved')
  p.once('dialog', (d) => d.dismiss())
  await tap('Cancel')
  assert.equal(await p.locator('dialog').count(), 1)
  p.once('dialog', (d) => d.accept())
  await tap('Cancel')
  await p.locator('dialog').waitFor({ state: 'hidden' })
  const rail = p.locator('aside.workspace-rail')
  await shot('desktop-rail')
  assert.equal((await rail.boundingBox()).width, 232)
  assert.deepEqual(await rail.locator('.nav-count').allTextContents(), ['1', '2'])
  await rail.getByRole('link', { name: 'Settings' }).click()
  await p.locator('.setup-links a').first().waitFor()
  await rail.getByRole('link', { name: 'Maintenance' }).click()
  await p.getByText('View maintenance', { exact: true }).first().click()
  await p.waitForURL('**/machines/m?tab=maintenance')
  assert.equal(await rail.getByRole('link', { name: 'Fleet Monitor' }).count(), 0)
  await rail.getByRole('link', { name: 'Machines', exact: true }).click()
  await p.locator('a[href="/events"]').first().waitFor()
  await p.goto(base + 'monitor?series=EN&view=grid')
  await p.waitForURL(url => url.pathname === '/machines' && url.searchParams.get('access') === 'ACTIVE')
  assert.equal(new URL(p.url()).searchParams.get('series'), 'EN')
  assert.equal(new URL(p.url()).searchParams.get('view'), 'grid')
  await tap('Clear filters')
  await tap('List view')
  await tap('Collapse sidebar')
  await shot('collapsed-rail')
  assert.equal((await rail.boundingBox()).width, 56)
  await tap('Account menu')
  await p.getByRole('menuitem', { name: 'My account' }).waitFor()
  await p.keyboard.press('Escape')
  await tap('Expand sidebar')
  fixtures['admin/fleet/overview'].active_breakdowns = 2
  await go('fleet')
  await p.getByText(/machine list and fleet total differ/).waitFor()
  fixtures['admin/fleet/overview'].active_breakdowns = 1
  await tap('Refresh')
  await p.getByText(/machine list and fleet total differ/).waitFor({ state: 'hidden' })
  await go('breakdowns')
  await p.getByText('Test interlock', { exact: true }).waitFor()
  assert.equal(await p.getByText('Stop', { exact: true }).count(), 1)
  assert.equal(await p.getByText('18 min', { exact: true }).count(), 2)
  assert.ok(
    await p
      .locator('.ledger tbody tr')
      .first()
      .evaluate((row) => row.offsetHeight < 100),
  )
  await tap('Inspect E-003')
  await p.getByText('Technical details', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await go('machines/m?tab=production')
  await p.locator('.trend').waitFor()
  await go('machines/m')
  await p.getByText('Latest readings').waitFor()
  await p.getByRole('link', { name: 'Investigate' }).tap()
  await p.waitForURL('**/machines/m?tab=breakdowns&active=true')
  await p.getByText('Test interlock', { exact: true }).waitFor()
  await p.setViewportSize({ width: 390, height: 844 })
  await p.locator('.filter-toggle').tap()
  await p.locator('#log-filters').waitFor()
  await check('expanded-breakdown-filters')
  await go('customers')
  console.log('Page checks', checks, [...failures].slice(0, 12))
  await tap('Dark mode')
  const checkNeutral = async (selector) => {
    const colors = await p
      .locator(selector)
      .evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor))
    assert.ok(colors.length, selector)
    for (const color of colors) {
      const [r, g, b] = color.match(/\d+/g).map(Number)
      assert.ok(r === g && g === b && r < 65, selector + ' ' + color)
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  await go('fleet')
  for (const selector of ['html', '.workspace-rail', '.bar', '.card']) await checkNeutral(selector)
  const navText = await p
    .locator('.workspace-rail .rail-link:not(.active)')
    .first()
    .evaluate((node) => getComputedStyle(node).color.match(/\d+/g).map(Number))
  assert.ok(navText.every((channel) => channel === navText[0] && channel >= 160))
  await shot('dark-overview')
  await go('catalogue')
  await shot('dark-models')
  await go('events')
  await p.locator('#log-filters .sc-date').first().click()
  await p.locator('.sc-calendar').waitFor()
  await checkNeutral('.sc-calendar')
  await shot('dark-events')
  await p.keyboard.press('Escape')
  await p.setViewportSize({ width: 390, height: 844 })
  await go('customers')
  await tap('Open menu')
  await p.locator('aside').waitFor()
  await shot('nav')
  await p.locator('.find').tap()
  await p.locator('dialog input').fill('VND')
  await p.locator('dialog a').first().tap()
  for (const key of [...sections, 'energy']) {
    await p.getByRole('combobox', { name: 'Machine section' }).tap()
    await p.locator('.sc-item[data-value="' + key + '"]').tap()
    await p.waitForURL((url) => (url.searchParams.get('tab') || 'overview') === key)
  }
  await p.locator('.machine-content .sc-trigger').first().waitFor()
  await tap('Edit machine')
  await p.locator('dialog').waitFor()
  await check('edit-machine')
  await p.locator('dialog .sc-date').first().click()
  await p.locator('dialog .rdp-day_button').first().waitFor()
  await checkNeutral('dialog[open]')
  await shot('drawer-calendar')
  await p.keyboard.press('Escape')
  await p.locator('.sc-calendar').waitFor({ state: 'hidden' })
  await p.locator('dialog .sc-trigger').first().tap()
  await p.locator('dialog .sc-item').first().waitFor()
  await p.keyboard.press('Escape')
  await p.locator('dialog .sc-list').waitFor({ state: 'hidden' })
  await tap('Cancel')
  await go('customers/b?tab=users')
  await tap('Manage access')
  await p.locator('dialog .account-grants').waitFor()
  await check('access')
  await tap('Cancel')
  for (const role of ['CLIENT_ADMIN', 'CLIENT_USER']) {
    user.role = role
    if (role === 'CLIENT_ADMIN') {
      await go('machines/m?tab=support')
      await p.getByText('Correcting a mould fault').waitFor()
      await p.getByPlaceholder('Search title or fault code').fill('not-a-fault')
      await p.getByText('No matching documents.').waitFor()
    }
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
  assert.deepEqual(errors, [])
  assert.deepEqual([...failures], [])
  console.log("All responsive assertions passed")
} finally {
  await p.close()
  await browser.close()
  await server.close()
}
