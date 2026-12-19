import React, { useState } from 'react'
import { Pencil, Trash2 } from 'lucide-react'
import { api } from '../api'
import { Button, Drawer, IconBtn } from './Controls'
import { PagedList } from './Pagination'

export function SeriesManager({ series, models, load, close, onChange }) {
  const [name, setName] = useState(''),
    [editing, edit] = useState(null),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  function select(item) {
    edit(item)
    setName(item?.name || '')
    fail('')
  }
  async function save(item, remove = false) {
    if (busy) return
    if (remove && !window.confirm('Delete the empty series “' + item.name + '”?')) return
    wait(true)
    fail('')
    try {
      const result = await api(
        'admin/machine-series' + (item ? '/' + item.id : ''),
        remove ? undefined : { name: name.trim() },
        remove ? 'DELETE' : item ? 'PATCH' : 'POST',
      )
      select(null)
      await load()
      onChange(item?.name, result?.name)
    } catch (e) {
      fail(e.status === 404 ? 'Series management requires the updated admin API.' : e.message)
    } finally {
      wait(false)
    }
  }
  return (
    <Drawer
      title="Manage series"
      close={() => {
        if (!busy) close()
      }}
    >
      <div className="fields">
        <form
          className="series-form"
          onSubmit={(e) => {
            e.preventDefault()
            save(editing)
          }}
        >
          <label>
            {editing ? 'Rename ' + editing.name : 'New series'}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={100}
              placeholder="Series name"
            />
          </label>
          <div className="buttons">
            {editing && (
              <Button disabled={busy} onClick={() => select(null)}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={busy || !name.trim()} primary>
              {editing ? 'Save name' : 'Add series'}
            </Button>
          </div>
        </form>
        {error && <p role="alert">{error}</p>}
        <small>Renaming updates every model in the series. Only empty series can be deleted.</small>
        <PagedList items={series} label="Series">
          {(item) => {
            const count = models.filter((m) => m.series === item.name).length
            return (
              <div className="item" key={item.id}>
                <div className="grow">
                  <b>{item.name}</b>
                  <small>
                    {count} {count === 1 ? 'model' : 'models'}
                  </small>
                </div>
                <IconBtn
                  icon={Pencil}
                  label={'Rename ' + item.name}
                  disabled={busy}
                  onClick={() => select(item)}
                />
                <IconBtn
                  icon={Trash2}
                  label={'Delete ' + item.name}
                  disabled={busy || count > 0}
                  onClick={() => save(item, true)}
                />
              </div>
            )
          }}
        </PagedList>
      </div>
    </Drawer>
  )
}
