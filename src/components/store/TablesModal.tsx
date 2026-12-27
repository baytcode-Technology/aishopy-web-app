'use client'

import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { createTables, updateTable, type StoreTable } from '@/core/api/tables'
import { getErrorMessage } from '@/core/lib/api-error'
import { useRef, useState, type FormEvent } from 'react'

const MAX_NAME_LENGTH = 40

function nameKey(name: string): string {
  return name.trim().toLowerCase()
}

/** Table names are unique per store, ignoring letter case. */
function findNameConflict(name: string, tables: StoreTable[], pending: string[] = []): string | null {
  const key = nameKey(name)
  if (pending.some((row) => nameKey(row) === key)) return 'Table already added'
  const saved = tables.find((table) => nameKey(table.name) === key)
  if (!saved) return null
  return saved.is_active
    ? 'Table already added'
    : `${saved.name} is already saved but off. Turn it on instead.`
}

export function AddTablesModal({
  open,
  storeId,
  tables,
  onClose,
  onAdded,
}: {
  open: boolean
  storeId: number
  tables: StoreTable[]
  onClose: () => void
  onAdded: (tables: StoreTable[]) => void
}) {
  const formRef = useRef<HTMLFormElement>(null)
  const [draft, setDraft] = useState('')
  const [names, setNames] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleAdd = (event: FormEvent) => {
    event.preventDefault()
    const name = draft.trim()
    if (!name || saving) return
    const conflict = findNameConflict(name, tables, names)
    if (conflict) {
      setError(conflict)
      return
    }
    setNames((current) => [...current, name])
    setDraft('')
    setError(null)
    formRef.current?.querySelector('input')?.focus()
  }

  // A name left in the field is saved too, so it is not lost if Add was not tapped.
  const typedName = draft.trim()
  const count = names.length + (typedName ? 1 : 0)

  const handleSave = async () => {
    if (count === 0) return
    if (typedName) {
      const conflict = findNameConflict(typedName, tables, names)
      if (conflict) {
        setError(conflict)
        return
      }
    }
    setSaving(true)
    setError(null)
    try {
      onAdded(await createTables(storeId, typedName ? [...names, typedName] : names))
      setNames([])
      setDraft('')
      onClose()
    } catch (e) {
      setError(getErrorMessage(e, 'Could not save tables'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title="Add tables"
      onClose={() => {
        if (!saving) onClose()
      }}
      footer={
        <Button
          label={count > 1 ? `Save ${count} tables` : 'Save table'}
          loading={saving}
          disabled={count === 0}
          onClick={() => void handleSave()}
        />
      }
    >
      <div className="flex flex-col gap-4">
        <form ref={formRef} onSubmit={handleAdd} className="flex flex-col gap-2">
          <div className="flex items-end gap-2">
            <Input
              label="Table name or number"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setError(null)
              }}
              placeholder="e.g. T1"
              maxLength={MAX_NAME_LENGTH}
              autoFocus
            />
            <div className="w-24 shrink-0">
              <Button type="submit" label="Add" variant="outline" disabled={!typedName || saving} />
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-[13px] font-medium text-[#E11D48]">
              {error}
            </p>
          ) : null}
        </form>

        {names.length > 0 ? (
          <ul className="overflow-hidden rounded-2xl border border-gray-200">
            {names.map((name, index) => (
              <li
                key={nameKey(name)}
                className={`flex items-center justify-between gap-3 px-4 py-3 ${
                  index > 0 ? 'border-t border-gray-200' : ''
                }`}
              >
                <span className="min-w-0 truncate text-[15px] font-semibold text-ink">{name}</span>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  disabled={saving}
                  onClick={() => {
                    setNames((current) => current.filter((row) => row !== name))
                    setError(null)
                  }}
                  className="shrink-0 text-[13px] font-semibold text-gray-500"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Modal>
  )
}

/** Mount with `key={table.id}` so the field starts from the chosen table. */
export function RenameTableModal({
  storeId,
  table,
  tables,
  onClose,
  onRenamed,
}: {
  storeId: number
  table: StoreTable
  tables: StoreTable[]
  onClose: () => void
  onRenamed: (table: StoreTable) => void
}) {
  const [name, setName] = useState(table.name)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const nextName = name.trim()

  const handleSave = async () => {
    if (!nextName || nextName === table.name || saving) return
    const conflict = findNameConflict(
      nextName,
      tables.filter((row) => row.id !== table.id),
    )
    if (conflict) {
      setError(conflict)
      return
    }
    setSaving(true)
    setError(null)
    try {
      onRenamed(await updateTable(storeId, table.id, { name: nextName }))
      onClose()
    } catch (e) {
      setError(getErrorMessage(e, 'Could not rename table'))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="Edit table"
      onClose={() => {
        if (!saving) onClose()
      }}
      footer={
        <Button
          label="Save"
          loading={saving}
          disabled={!nextName || nextName === table.name}
          onClick={() => void handleSave()}
        />
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleSave()
        }}
      >
        <Input
          label="Table name or number"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError(null)
          }}
          maxLength={MAX_NAME_LENGTH}
          error={error ?? undefined}
          autoFocus
        />
      </form>
    </Modal>
  )
}
