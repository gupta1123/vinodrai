import test from 'node:test'
import assert from 'node:assert/strict'
import { hiddenField, installationRows, modelRows, settingsRows } from './machineDisplay.js'

test('storage references are hidden in generic detail views', () => {
  for (const key of ['photo_url','photo_preview_url','photo_thumbnail_url','image_path','signed_url','access_token']) {
    assert.equal(hiddenField(key, 'value'), true, key)
  }
  assert.equal(hiddenField('attachment', 'https://example.invalid/file?token=abc'), true)
  assert.equal(hiddenField('serial_number', 'VR-01'), false)
})

test('machine summaries ignore new internal fields and distinguish missing values from zero', () => {
  const privateData = { created_at:'internal', future_diagnostic:'internal', photo_preview_url:'internal' }
  assert.deepEqual(modelRows(privateData), [])
  assert.deepEqual(settingsRows(privateData), [])
  assert.deepEqual(installationRows({...privateData, installation:{running_hours:0}}, '2026-01-01'),
    [['Fuel type','Unknown'], ['Running hours',0]])
  assert.deepEqual(modelRows({specifications:{load_hp:1.5},typical_cycle_max_mins:60}),
    [['Electrical load','1.5 HP'], ['Typical cycle','Up to 60 min']])
})
