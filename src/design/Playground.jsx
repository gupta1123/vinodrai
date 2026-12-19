import DatePicker from '../ui/CalendarField'
import { Select } from '../ui/Pickers'
import React, { useState } from 'react'
import { Plus, Pencil, Trash2, X } from 'lucide-react'
import { ActionMenu, Button, Drawer, IconBtn, SearchField, Table, Tabs } from '../ui/Controls'
import { Metrics, State } from '../ui/Monitoring'

export default function Playground() {
  const [open, panel] = useState(''),
    [name, change] = useState('Sample machine'),
    [q, search] = useState(''),
    [tab, set] = useState('All')
  const list = [
    'Online',
    'Offline',
    'Stale',
    'Unknown',
    'Running',
    'Warning',
    'Critical',
    'Resolved',
  ]
  const items = list
    .map((value, id) => ({ id, value }))
    .filter(
      (x) =>
        x.value.toLowerCase().includes(q.toLowerCase()) &&
        (tab === 'All' || ['Warning', 'Critical'].includes(x.value)),
    )
  return (
    <div className="stack">
      <section className="card live stack">
        <p>Development preview · All examples use local sample data.</p>
        <div className="swatches">
          {['brand', 'surface', 'soft', 'ink', 'muted', 'green', 'warning', 'danger'].map((key) => (
            <div key={key}>
              <div style={{ background: 'var(--' + key + ')' }} />
              {key}
            </div>
          ))}
        </div>
        <div className="buttons">
          <Button primary icon={Plus} onClick={() => panel('Edit sample')}>
            Side panel
          </Button>
          <Button onClick={() => panel('Remove sample?')}>Confirmation</Button>
          <Button disabled>Disabled</Button>
          <IconBtn label="Clear search" icon={X} onClick={() => search('')} />
          <ActionMenu
            label="Example actions"
            items={[
              ['Edit', Pencil, () => panel('Edit sample')],
              ['Remove', Trash2, () => panel('Remove sample?'), true],
            ]}
          />
        </div>
      </section>
      <Metrics
        items={[
          [name, 176, '°C'],
          ['Major axis', 4.2, 'rpm'],
          ['Produced today', 183],
        ]}
      />
      <section className="card directory">
        <div className="tools">
          <Tabs
            value={tab}
            items={[
              ['All', 'All'],
              ['Alerts', 'Alerts'],
            ]}
            set={set}
          />
          <SearchField placeholder="Search states" value={q} set={search} />
        </div>
        <Table
          caption="Status examples"
          items={items}
          columns={[
            ['Label', (r) => r.value],
            ['Example', (r) => <State value={r.value} />],
            [
              'Details',
              (r) => (
                <button onClick={() => panel(r.value)} className="text-link">
                  View
                </button>
              ),
            ],
          ]}
        />
      </section>
      <div className="loading">Loading sample…</div>
      <div className="attention">Example warning</div>
      {open && (
        <Drawer title={open} kind={open.endsWith('?') ? 'confirm' : ''} close={() => panel('')}>
          <form
            className="editor"
            onSubmit={(e) => {
              e.preventDefault()
              if (open === 'Edit sample') change(e.currentTarget.elements.example.value)
              if (open.endsWith('?')) change('Sample machine')
              panel('')
            }}
          >
            <div className="fields">
              {open === 'Edit sample' ? (
                <>
                  <label>
                    Machine name
                    <input name="example" required defaultValue={name} />
                  </label>
                  <label>
                    Reading
                    <Select>
                      <option>Temperature</option>
                      <option>Speed</option>
                    </Select>
                  </label>
                  <label>
                    Schedule
                    <DatePicker type="datetime-local" />
                  </label>
                </>
              ) : open.endsWith('?') ? (
                'Reset the example to its original name?'
              ) : (
                <State value={open} />
              )}
            </div>
            <footer>
              <Button onClick={() => panel('')}>Cancel</Button>
              <Button type="submit" danger={open.endsWith('?')} primary={!open.endsWith('?')}>
                {open.endsWith('?') ? 'Reset' : 'Done'}
              </Button>
            </footer>
          </form>
        </Drawer>
      )}
    </div>
  )
}
