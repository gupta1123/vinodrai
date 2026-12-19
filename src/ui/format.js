export const words = (s) =>
  s == null || s === ''
    ? 'Unknown'
    : String(s)
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase())
export function connection(m) {
  const flag = m.is_online ?? m.online
  return words(
    m.connectivity_status ||
      m.online_status ||
      (flag === true ? 'Online' : flag === false ? 'Offline' : null),
  )
}
export function duration(seconds) {
  if (seconds == null || seconds === '' || !Number.isFinite(Number(seconds))) return '—'
  const t = Math.round(Number(seconds))
  return (
    [Math.floor(t / 3600) + ' hr', (Math.floor(t / 60) % 60) + ' min', (t % 60) + ' sec']
      .filter((x) => !x.startsWith('0 '))
      .join(' ') || '0 sec'
  )
}
export function localTime(value) {
  if (!value || isNaN(Date.parse(value))) return 'Unknown'
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
export const issue = (m) =>
  m.active_breakdown_count > 0 ||
  ['Offline', 'Stale'].includes(connection(m)) ||
  m.sync_status === 'FAILED'
export const summaryFaults = (list) =>
  list.reduce((n, m) => n + (Number(m.active_breakdown_count) || 0), 0)
export const scopeLabel = (role) =>
  ({ CLIENT_ADMIN: 'Customer admin', CLIENT_USER: 'Customer user' })[role] || words(role)
