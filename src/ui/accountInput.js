const val = (s) => s?.trim() || undefined
export function customerInput(data, editing) {
  const { setup, admin_name, username, password, admin_email, admin_phone, ...company } = data
  for (const k in company)
    if (typeof company[k] === 'string') company[k] = val(company[k]) ?? (editing ? null : undefined)
  if (!editing && setup !== 'later')
    company.admin = {
      name: admin_name.trim(),
      username: username.trim(),
      phone: val(admin_phone),
      email: val(admin_email),
      ...(setup === 'link' ? { pending: true } : { password }),
    }
  return company
}
export function memberInput(data) {
  const { setup, access, ...u } = data
  u.name = u.name.trim()
  if ('username' in u) u.username = u.username.trim()
  if (!u.phone) delete u.phone
  if (!u.email) delete u.email
  if (setup === 'link') u.pending = true
  if (access) Object.assign(u, JSON.parse(access))
  return u
}
