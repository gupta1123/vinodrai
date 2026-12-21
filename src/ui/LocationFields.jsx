import React, { useEffect, useState, useId } from 'react'
import { getCountryCallingCode, isSupportedCountry } from 'libphonenumber-js/min'
import countries from '../generated-locations/countries.json'
import './location.css'

const regions = import.meta.glob('../generated-locations/??.json', { import: 'default' })
const prefixes = countries.filter(([iso]) => isSupportedCountry(iso))
  .map(([iso, name]) => ({ iso, name, code: '+' + getCountryCallingCode(iso) }))
const countryCode = (country) => countries.find(([, name]) => name === country)?.[0]
const sorted = (values) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en'))

function Place({ label, name, value, change, options, required, loading, custom, placeholder }) {
  const [manual, setManual] = useState(false)
  if (manual) return (
    <div className="custom-place">
      <label>{label}{required && ' *'}
        <input autoFocus name={name} value={value} required={required} maxLength={100}
          pattern=".*\S.*" onChange={e => change(e.target.value)} />
      </label>
      <button type="button" className="text-link" onClick={() => { change(''); setManual(false) }}>
        Choose from list
      </button>
    </div>
  )
  return (
    <label>{label}{required && ' *'}
      <select name={name} value={value} required={required} onChange={e => {
        const add = e.target.value === '__add'
        change(add ? '' : e.target.value)
        setManual(add)
      }}>
        <option value="">{loading ? 'Loading…' : placeholder}</option>
        {sorted([...options, value]).map(item => <option key={item}>{item}</option>)}
        {custom && <option value="__add">+ {custom}</option>}
      </select>
    </label>
  )
}

export function LocationFields({ initial, required, onCountry, children, customers = [] }) {
  const [country, setCountry] = useState(initial.country ?? 'India')
  const [state, setState] = useState(initial.region || '')
  const [city, setCity] = useState(initial.city || '')
  const [directory, setDirectory] = useState(null)
  const iso = countryCode(country)
  useEffect(() => {
    let active = true
    const load = regions['../generated-locations/' + iso + '.json']
    if (load) load().then(data => { if (active) setDirectory(data) })
      .catch(() => { if (active) setDirectory({}) })
    else setDirectory({})
    return () => { active = false }
  }, [iso])
  const states = Object.keys(directory || {}).filter(Boolean)
  const cities = state ? directory?.[state] : directory?.['']
  const savedCities = customers.filter(c => c.country === country && (c.region || '') === state).map(c => c.city)
  return (
    <div className="location-grid">
      <Place name="country" label="Country" required={required} options={countries.map(c => c[1])}
        value={country} placeholder="Select country" change={next => {
          setCountry(next); setState(''); setCity(''); setDirectory(null); onCountry?.(next)
        }} />
      <Place key={country} name="region" label="State or province" options={states}
        loading={!directory} placeholder="Select state" custom="Enter another state"
        value={state} change={next => { setState(next); setCity('') }} />
      <Place key={country + ':' + state} name="city" label="City" required={required}
        options={[...(cities || []), ...savedCities]} loading={!directory} custom="Add a city"
        placeholder={!state && states.length ? 'Choose a state first' : 'Select city'}
        value={city} change={setCity} />
      {children}
    </div>
  )
}

function splitPhone(raw) {
  const compact = raw.replace(/[\s()-]/g, '')
  const code = prefixes.find(p => compact.startsWith(p.code))?.code
  return code ? { code, number: compact.slice(code.length) } : { number: raw }
}

export function PhoneField({ country, label, name, initial = '', required, onChange }) {
  const id = useId()
  const [entry, setEntry] = useState(() => splitPhone(initial || ''))
  const base = prefixes.find(p => p.iso === countryCode(country)) || prefixes.find(p => p.iso === 'IN')
  const selected = prefixes.find(p => p.iso === entry.iso) ||
    (entry.code && entry.code !== base.code ? prefixes.find(p => p.code === entry.code) : base)
  const code = selected.code
  const digits = entry.number.replace(/\D/g, '')
  const full = entry.changed ? (digits ? code + digits : '') : initial || ''
  useEffect(() => { onChange?.(full) }, [full, onChange])
  return (
    <div className="phone-field">
      <label htmlFor={id}>{label}{required && ' *'}</label>
      <div className="phone-parts">
        <div className="dial-picker">
          <select aria-label={label + ' country code'} value={selected.iso}
            onChange={e => setEntry({ ...entry, changed: true, iso: e.target.value })}>
            {prefixes.map(p => <option key={p.iso} value={p.iso}>{p.name} ({p.code})</option>)}
          </select>
          <span aria-hidden="true">{code}</span>
        </div>
        <input id={id} type="tel" inputMode="tel" autoComplete="tel-national" required={required}
          placeholder="Phone number" value={entry.number}
          pattern={entry.changed ? '[0-9]{6,' + (16-code.length) + '}' : undefined}
          title="Enter the local number without the country code"
          onChange={e => {
            const raw = e.target.value.trimStart()
            const parts = raw.startsWith('+') ? splitPhone(raw) : { number: raw }
            setEntry({ changed: true, iso: parts.code ? undefined : selected.iso, code: parts.code || code, number: parts.number.replace(/\D/g, '') })
          }} />
        <input type="hidden" name={name} value={full} />
      </div>
    </div>
  )
}
