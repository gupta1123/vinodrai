import React, { useContext, useEffect, useRef, useState } from 'react'
import { ImagePlus, FileText, Upload, Trash2 } from 'lucide-react'
import { Button, IconBtn } from './Controls'
import { MediaPreview, fileSize } from './MediaPreview'
import { PickerChange, Select } from './Pickers'
import './attachments.css'

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
export function Attachment({ slot, title, stored, url, fallback }) {
  const picker = useRef(null),
    mark = useContext(PickerChange)
  const [file, choose] = useState(null),
    [removed, remove] = useState(false),
    [error, fail] = useState(''),
    [drag, hover] = useState(false)
  const [preview, show] = useState('')
  const photo = slot === 'photo',
    limit = photo ? 5 : 10,
    types = photo ? imageTypes : ['application/pdf']
  const original = stored?.url || (/^https:\/\//i.test(url) ? url : undefined)
  const saved = !!(stored || original)
  const own = file || (!removed && saved)
  const image = file ? preview : own ? original : fallback
  const Icon = photo ? ImagePlus : FileText
  useEffect(() => {
    if (!file) return
    const object = URL.createObjectURL(file)
    show(object)
    return () => URL.revokeObjectURL(object)
  }, [file])
  function select(value, clear = false) {
    if (
      value &&
      (!types.includes(value.type) ||
        !value.size ||
        value.size > limit * 1024 * 1024 ||
        value.name.length > 255)
    ) {
      const previous = new DataTransfer()
      if (file) previous.items.add(file)
      picker.current.files = previous.files
      fail(
        'Choose ' +
          (photo ? 'a JPG, PNG or WebP' : 'a PDF') +
          ' up to ' +
          limit +
          ' MB with a name under 256 characters.',
      )
      return
    }
    const transfer = new DataTransfer()
    if (value) transfer.items.add(value)
    picker.current.files = transfer.files
    choose(value)
    remove(clear)
    fail('')
    mark(true)
  }
  return (
    <div className="asset-field">
      <div
        className="asset-zone"
        data-drag={drag}
        onDragOver={(e) => {
          e.preventDefault()
          hover(true)
        }}
        onDragLeave={() => hover(false)}
        onDrop={(e) => {
          e.preventDefault()
          hover(false)
          if (e.dataTransfer.files[0]) select(e.dataTransfer.files[0])
        }}
      >
        {image ? (
          <MediaPreview
            src={image}
            photo={photo}
            name={file?.name || stored?.name}
            title={title}
            variant="upload"
            stored={file || !own ? undefined : stored}
          />
        ) : (
          <Icon className="asset-glyph" />
        )}
        <div className="asset-label">
          <strong>{title}</strong>
          {own ? (
            <small>
              {file?.name || stored?.name || 'Existing link'}
              {file && ' · ' + fileSize(file.size)}
            </small>
          ) : (
            <small>
              {fallback ? 'Using model photo' : removed ? 'Removed on save' : 'Drop a file here'}
            </small>
          )}
          <small>
            {photo ? 'JPG, PNG, WebP' : 'PDF'} · Up to {limit} MB
          </small>
        </div>
        <div className="asset-actions">
          <Button
            icon={Upload}
            aria-label={(own ? 'Replace ' : 'Upload ') + title.toLowerCase()}
            onClick={() => picker.current.click()}
          >
            {own ? 'Replace' : 'Upload'}
          </Button>
          {own && (
            <IconBtn
              label={'Remove ' + title.toLowerCase()}
              icon={Trash2}
              onClick={() => select(null, saved)}
            />
          )}
          {saved && (removed || file) && <Button onClick={() => select(null)}>Undo</Button>}
        </div>
        <input
          hidden
          type="file"
          name={'asset_' + slot}
          aria-label={title}
          ref={picker}
          accept={types.join(',')}
          onChange={(e) => {
            if (e.target.files[0]) select(e.target.files[0])
          }}
        />
        {removed && <input type="hidden" name={'remove_' + slot} value="yes" />}
      </div>
      {error && (
        <small role="alert">
          {error}{' '}
          <button type="button" onClick={() => fail('')}>
            Dismiss
          </button>
        </small>
      )}
    </div>
  )
}

export function ProfilePicker({
  profiles = [],
  modelId,
  current,
  name = 'monitoring_profile',
  defaultProfile,
}) {
  const options = [
    ...new Set(
      profiles
        .filter((p) => !p.model_id || p.model_id === modelId)
        .map((p) => p.profile_name)
        .filter(Boolean),
    ),
  ].sort()
  const existing = current || defaultProfile
  const missing = existing && !options.includes(existing)
  return (
    <div className="profile-picker">
      <label>
        Monitoring profile
        <Select name={name} defaultValue={existing || ''}>
          <option value="">No profile</option>
          {missing && <option value={existing}>{existing} (unavailable)</option>}
          {options.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </label>
      {missing ? (
        <small>Check this profile in Tag mappings before saving.</small>
      ) : (
        !options.length && <small>Add a named tag mapping to make a profile available.</small>
      )}
    </div>
  )
}

export async function collectFiles(form, data, enabled) {
  const changes = {}
  for (const slot of ['photo', 'manual', 'sheet']) {
    const file = data['asset_' + slot]
    if (data['remove_' + slot]) changes[slot] = null
    else if (file?.size) {
      const file_base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(Error('Could not read ' + file.name))
        reader.onload = () => resolve(reader.result.split(',')[1])
        reader.readAsDataURL(file)
      })
      changes[slot] = { name: file.name, content_type: file.type, file_base64 }
    }
    delete data['asset_' + slot]
    delete data['remove_' + slot]
  }
  if (form.querySelector('.asset-field [role=alert]'))
    throw Error('Fix or dismiss the file error before saving.')
  if (Object.keys(changes).length && !enabled)
    throw Error('File uploads require the updated admin API. No changes were saved.')
  return changes
}
