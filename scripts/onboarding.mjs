import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const browser = await chromium.launch({ channel: 'chrome' })
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 5191 } })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  const fixtures = {
    'auth/login': { access_token: 'fixture', refresh_token: 'fixture' },
    'auth/me': { user: { role:'SUPER_ADMIN', name:'Administrator' } },
    'admin/buyers': { data: [{ id:'buyer', company_name:'Sample Plastics', is_active:true, users:[] }] },
    'admin/machines': { data: [{id:'m', tenant_id:'buyer', serial_number:'VR-001', model_id:'en', model:'EN 2000'}] },
    'admin/machine-models': { accounts_ready: true, lifecycle:true, data: [
      {id:'en', series:'EN', model_code:'EN 2000', capacity_litres:2000, default_fuel_type:'DIESEL',
        specifications:{ configurations:[{litres:2000,count:1}] }},
    ] },
  }
  await page.route('**/api/v1/**', r => r.fulfill({ json: fixtures[r.request().url().split('v1/')[1].split('?')[0]] || {data:[]} }))
  const base = server.resolvedUrls.local[0]
  await page.goto(base+'login')
  const field = name => page.locator('[name="'+name+'"]')
  await field('username').fill('admin')
  await field('password').fill('fixture')
  await page.getByRole('button',{name:'Sign in'}).click()
  await page.waitForURL('**/fleet')
  const machines = fixtures['admin/machines'].data
  Object.assign(machines[0], {status:'ACTIVE', online:true, run_state:'RUNNING', active_breakdown_count:0})
  machines.push(
    {...machines[0],id:'offline',serial_number:'VR-003',online:false,run_state:'STOPPED',active_breakdown_count:1},
    {...machines[0],id:'inactive',serial_number:'VR-004',status:'DEACTIVATED',online:null,run_state:null}
  )
  await page.goto(base+'machines')
  const shortcuts = page.locator('.machine-shortcuts')
  await shortcuts.waitFor()
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({width,height:820})
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/machines-'+width+'.png'})
  }
  await shortcuts.getByRole('button',{name:'Filters',exact:true}).click()
  await page.getByRole('combobox',{name:'Customer',exact:true}).waitFor()
  await shortcuts.getByRole('button',{name:'Hide filters'}).click()
  for (const [label, ids] of Object.entries({
    Online:['VR-001'], Offline:['VR-003'], Running:['VR-001'],
    Breakdowns:['VR-003'], Inactive:['VR-004'], All:['VR-001','VR-003','VR-004']
  })) {
    await shortcuts.getByRole('button',{name:label,exact:true}).click()
    await page.locator('.unit-link').filter({hasText:ids[0]}).first().waitFor()
    if (label === 'All') {
      await page.setViewportSize({width:1280,height:900})
      await page.locator('.unit-link').filter({hasText:ids[2]}).first().waitFor()
    }
    assert.deepEqual(await page.locator('.unit-link').allTextContents(),ids)
  }
  await shortcuts.getByRole('link',{name:'View events'}).click()
  await page.waitForURL('**/events')
  const machine = machines[0]
  Object.assign(machine, {fuel_type:'DIESEL', commissioning_date:'2026-12-18',
    installation:{location:'Main plant', warranty_end:'2028-12-18'}})
  const internal = {
    photo_thumbnail_url:'https://example.invalid/thumb?token=PRIVATE_LINK',
    photo_preview_url:'https://example.invalid/preview?token=PRIVATE_LINK',
    future_internal_field:'PRIVATE_FIELD', created_at:'2026-02-01',
    telemetry_mode:'SIMULATED', stale_threshold_seconds:300,
  }
  fixtures['machines/m'] = {...machine, ...internal, model_info:{
    typical_cycle_min_mins:35, typical_cycle_max_mins:60, ...internal,
  }, latest_snapshot:{oven_temp_c:0, debug:'PRIVATE_FIELD'}}
  fixtures['admin/machines/m'] = {...machine, ...internal}
  await page.goto(base+'machines/m')
  await page.getByText('Model specifications',{exact:true}).waitFor()
  const content = page.locator('.machine-content')
  const overview = await content.innerText()
  assert.doesNotMatch(overview,/PRIVATE_|thumbnail|preview url|diagnostics|Created at|Telemetry mode/i)
  for(const value of ['Main plant','Diesel','18 Dec 2026','2,000 L','35–60 min','Oven temperature']) {
    assert.ok(overview.includes(value), value)
  }
  for(const width of [1280,390]) {
    await page.setViewportSize({width,height:900})
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/overview-'+width+'.png',fullPage:true})
  }
  await page.goto(base+'machines/m?tab=settings')
  await page.getByText('Monitoring settings',{exact:true}).waitFor()
  assert.doesNotMatch(await content.innerText(),/PRIVATE_|thumbnail|preview url/i)
  await page.goto(base+'customers/new')
  const form = () => page.locator('form').evaluate(el=>Object.fromEntries(new FormData(el)))
  assert.equal(await field('country').inputValue(),'India')
  await field('region').selectOption('Maharashtra')
  await field('city').selectOption('Jalna')
  await field('country').selectOption('United States')
  assert.equal((await form()).city,'')
  assert.equal((await form()).region,'')
  await field('region').selectOption('California')
  await field('city').selectOption('San Francisco')
  await field('country').selectOption('India')
  await field('region').selectOption('Maharashtra')
  await field('city').selectOption('__add')
  await field('city').fill('New Town')
  assert.equal((await form()).city,'New Town')
  await page.getByText('Choose from list').click()
  await field('city').selectOption('Jalna')
  await page.getByLabel(/^Mobile\s*\*$/).fill('9876543210')
  assert.equal((await form()).admin_phone,'+919876543210')
  await page.getByLabel('Mobile country code').selectOption('GB')
  assert.equal((await form()).contact_phone,'+449876543210')
  await page.getByLabel('Mobile country code').selectOption('IN')
  await page.getByRole('button',{name:'Generate'}).click()
  const buttons = page.locator('.choices button')
  assert.equal(await buttons.count(),3)
  await buttons.nth(1).click()
  assert.match((await form()).password,/^([A-Z][a-z]+){4}@\d{4}$/)
  for (const width of [1280,390,320]) {
    await page.setViewportSize({width,height:860})
    await buttons.last().scrollIntoViewIfNeeded()
    assert.ok(await field('password').evaluate(input => input.clientWidth > 100))
    const boxes = await buttons.evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect().toJSON()))
    assert.ok(boxes.every((b,i)=>b.right<=width && (!i || b.top>=boxes[i-1].bottom)))
    if(process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/onboard-'+width+'.png'})
  }
  let saved
  await page.route('**/api/v1/admin/machines*', route => {
    if (route.request().method() !== 'POST') return route.fallback()
    saved = route.request().postDataJSON()
    return route.fulfill({ status:201, json:{...saved,id:'registered'} })
  })
  await page.setViewportSize({width:1280,height:900})
  await page.goto(base+'customers/buyer?tab=machines')
  const click = name => page.getByRole('button',{name,exact:true}).first().click()
  await click('Add machine')
  await field('model').fill('EN')
  await page.getByRole('option',{name:/EN 2000/}).click()
  assert.equal((await form()).tenant_id,'buyer')
  assert.equal((await form()).fuel_type,'DIESEL')
  await field('serial_number').fill('VR-001')
  await click('Register machine')
  assert.equal(saved, undefined)
  await page.getByText('This serial number is already registered.').waitFor()
  await field('serial_number').fill('VR-002')
  await field('nickname').fill('Line 2')
  for (const width of [1280,390]) {
    await page.setViewportSize({width,height:900})
    if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/register-'+width+'.png'})
  }
  await click('Register machine')
  await page.getByText('Machine registered',{exact:true}).waitFor()
  assert.equal(saved.model_id,'en')
  assert.equal(saved.serial_number,'VR-002')
  assert.equal(saved.sync_enabled,false)
  assert.equal(saved.installation.configuration.litres,2000)
  await click('Add another machine')
  await field('serial_number').waitFor()
  assert.equal((await form()).serial_number,'')
  assert.equal((await form()).nickname,'')
  assert.equal((await form()).model_id,'en')
  assert.equal((await form()).tenant_id,'buyer')
  console.log('Onboarding and registration checks passed')
} finally {
  await browser.close()
  await server.close()
}
