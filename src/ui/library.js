export function machineSearchKey(text) {
  return text.toLowerCase().replace(/×/g, 'x').replace(/[\s._-]+/g, '')
}

export function machineLabel(machine, app) {
  const customer = app.customer(machine.customer)?.name || machine.tenant?.company_name
  const model = machine.modelName || app.model(machine.model)?.code
  return [
    customer || 'Customer unavailable',
    model || 'Model unavailable',
    machine.serial_number || machine.code || machine.id,
  ].join(' · ')
}

export function hasContact(info) {
  return ['phone', 'mobile', 'email', 'website', 'address'].some((k) => info?.[k]?.trim())
}

export function missingManuals(models, files) {
  const covered = new Set(files.filter((f) => f.slot === 'manual').map((f) => f.model))
  return models.filter((m) => !covered.has(m.code))
}

export function publication(item, overridden) {
  if (item.archived) return 'archived'
  if (item.slot && overridden.has(item.slot)) return 'replaced'
  return item.published ? 'published' : 'draft'
}

export function audience(user, machine, customer) {
  if (!customer?.active || !user.is_active || user.tenant_id !== machine.customer) return 'blocked'
  if (machine.status !== 'ACTIVE') return 'unassigned'
  if (user.role === 'CLIENT_ADMIN') return 'full'
  const grant = user.permissions?.find((p) => p.machine_id === machine.id)
  if (!grant) return 'unassigned'
  return grant.allowed_modules.includes('MANUALS') ? 'full' : 'general'
}

export function applicable(item, machine, model) {
  if (!machine && !model) return true
  if (item.archived) return false
  if (item.is_general) return true
  if (item.machine_id) return item.machine_id === machine?.id
  return !!item.model && item.model === (machine?.modelName || model?.code)
}

export function modelFiles(models) {
  return models.flatMap((model) =>
    ['manual', 'sheet'].flatMap((slot) => {
      const file = model.files?.[slot]
      const url = file?.url || model.specifications?.[slot + '_url']
      if (!url?.startsWith('https://')) return []
      return [
        {
          id: model.id + '-' + slot,
          model: model.code,
          catalogue: model,
          slot,
          title: slot === 'manual' ? 'Operating manual' : 'Specification sheet',
          doc_type: 'MANUAL',
          published: true,
          file_name: file?.name,
          download_url: url,
          file,
        },
      ]
    }),
  )
}
