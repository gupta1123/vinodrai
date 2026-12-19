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
