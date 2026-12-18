const key = 'vinodrai.phase1'
const session = () => JSON.parse(sessionStorage.getItem(key) || '{}')
let refreshing
export function clear() {
  sessionStorage.removeItem(key)
  window.dispatchEvent(new Event('signedout'))
}
async function send(path, body, method, token) {
  const response = await fetch('/api/v1/' + path, {
    method,
    cache: 'no-store',
    credentials: 'omit',
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (response.ok && path.includes('/exports?')) return response.blob()
  if (response.status === 204) return null
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload)
    throw Object.assign(
      new Error(
        payload?.message ||
          payload?.error?.message ||
          'Unable to complete request (' + response.status + ').',
      ),
      { status: response.status },
    )
  return payload
}
function remember(data) {
  if (!data.access_token || !data.refresh_token) throw Error('Missing login tokens.')
  sessionStorage.setItem(
    key,
    JSON.stringify({ access_token: data.access_token, refresh_token: data.refresh_token }),
  )
}
export async function login({ username, password }) {
  remember(await send('auth/login', { username: username.trim(), password }, 'POST'))
}
export function buyerPayload({ admin_name, username, password, contact_email, ...company }) {
  const email = contact_email?.trim()
  return {
    ...company,
    ...(email ? { contact_email: email } : {}),
    admin: { name: admin_name, username: username.trim(), password },
  }
}
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const { access_token, refresh_token } = session()
  if (!access_token) {
    clear()
    throw Error('Sign in again.')
  }
  try {
    return await send(path, body, method, access_token)
  } catch (error) {
    if (error.status !== 401) throw error
    if (session().access_token === access_token) {
      refreshing ??= send('auth/refresh', { refresh_token }, 'POST')
        .then((data) => {
          if (session().refresh_token === refresh_token) remember(data)
        })
        .finally(() => {
          refreshing = null
        })
      try {
        await refreshing
      } catch (e) {
        if ([400, 401, 403].includes(e.status)) clear()
        throw e
      }
    }
    const token = session().access_token
    if (!token) throw error
    try {
      return await send(path, body, method, token)
    } catch (e) {
      if (e.status === 401) clear()
      throw e
    }
  }
}
export const rows = (r) => (Array.isArray(r) ? r : Array.isArray(r?.data) ? r.data : [])
export async function list(path) {
  const result = []
  for (let page = 1; ; page++) {
    const r = await api(path + (path.includes('?') ? '&' : '?') + 'page=' + page + '&page_size=20')
    const batch = rows(r),
      info = r.pagination
    if (page > 1 && batch[0]?.id && batch[0].id === result[0]?.id)
      throw Error('Unexpected repeated page.')
    result.push(...batch)
    if (
      !batch.length ||
      !info ||
      !(
        info.has_next ??
        info.has_more ??
        (info.total_pages
          ? page < info.total_pages
          : result.length < (info.total ?? info.total_count))
      )
    )
      return result
  }
}
export async function workspace() {
  const profile = await api('auth/me'),
    user = profile.user || profile.data?.user
  if (!user) throw Error('Missing user profile.')
  const admin = ['SUPER_ADMIN', 'DEVELOPER_SUPERADMIN'].includes(user.role)
  const manager = user.role === 'CLIENT_ADMIN'
  const [buyers, units, catalogue] = await Promise.all(
    admin
      ? [list('admin/buyers'), list('admin/machines'), api('admin/machine-models')]
      : [[], api('machines').then(rows), []],
  )
  const models = rows(catalogue).map((p) => ({
    ...p,
    name: p.model_name || p.model || p.name || p.id,
    series: p.series || 'Other',
    image: p.image_url,
  }))
  const machines = units.map((m) => {
    let p = models.find((p) => p.id === m.model_id) || models.find((p) => p.name === m.model)
    if (!p) {
      p = {
        id: m.model_id || 'model:' + m.model,
        name: m.model || '—',
        series: m.model_info?.series || 'Other',
      }
      models.push(p)
    }
    return {
      ...m,
      code: m.serial_number || m.id,
      model: p.id,
      modelName: m.model || p.name,
      customer: m.tenant_id || m.tenant?.id,
    }
  })
  const customers = buyers.map((c) => ({
    ...c,
    name: c.company_name || c.name || c.id,
    person: c.contact_name,
    phone: c.contact_phone,
    email: c.contact_email,
    active: c.is_active !== false,
  }))
  return {
    revision: crypto.randomUUID(),
    permissions: profile.permissions,
    user,
    admin,
    manager,
    models,
    machines,
    customers,
    series: [...new Set(models.map((p) => p.series))].map((name) => ({ id: name, name })),
  }
}
