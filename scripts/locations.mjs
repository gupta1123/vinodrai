// Split the directory by country so onboarding never downloads the worldwide city list.
import directory from 'country-state-city'
import { mkdirSync, writeFileSync } from 'node:fs'
const out = new URL('../src/generated-locations/', import.meta.url)
mkdirSync(out, { recursive: true })
const { Country, State, City } = directory
const countries = Country.getAllCountries().map(({ isoCode, name }) => [isoCode, name])
const regions = new Map(countries.map(([code]) => [code, {}]))
const names = new Map()
for (const state of State.getAllStates()) {
  names.set(state.countryCode + ':' + state.isoCode, state.name)
  regions.get(state.countryCode)[state.name] = []
}
for (const city of City.getAllCities()) {
  const state = names.get(city.countryCode + ':' + city.stateCode) || ''
  const group = regions.get(city.countryCode)
  ;(group[state] ??= []).push(city.name)
}
for (const [code, data] of regions) {
  writeFileSync(new URL(code + '.json', out), JSON.stringify(data))
}
writeFileSync(new URL('countries.json', out), JSON.stringify(countries))
