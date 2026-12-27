'use client'

import { OrderSearchBar } from '@/components/orders/order-create/OrderSearchBar'
import type { StoreTable } from '@/core/api/tables'
import { useMemo, useState } from 'react'

type Props = {
  tables: StoreTable[]
  tableId: number | null
  onChange: (tableId: number | null) => void
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
        selected ? 'border-ink' : 'border-gray-300'
      }`}
    >
      {selected ? <span className="h-2.5 w-2.5 rounded-full bg-ink" /> : null}
    </span>
  )
}

export function TablePicker({ tables, tableId, onChange }: Props) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return tables
    return tables.filter((table) => table.name.toLowerCase().includes(needle))
  }, [query, tables])

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] font-bold tracking-wide text-gray-600">Table (optional)</p>
      <OrderSearchBar value={query} onChange={setQuery} placeholder="Search tables" />
      <div role="radiogroup" aria-label="Table" className="flex flex-col gap-2">
        <button
          type="button"
          role="radio"
          aria-checked={tableId == null}
          onClick={() => onChange(null)}
          className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left ${
            tableId == null ? 'border-ink bg-gray-50' : 'border-gray-200'
          }`}
        >
          <RadioMark selected={tableId == null} />
          <span className="text-[15px] font-semibold text-ink">No table</span>
        </button>
        {filtered.map((table) => {
          const selected = tableId === table.id
          return (
            <button
              key={table.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(table.id)}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left ${
                selected ? 'border-ink bg-gray-50' : 'border-gray-200'
              }`}
            >
              <RadioMark selected={selected} />
              <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">
                {table.name}
                {table.open_order_id ? (
                  <span className="mt-0.5 block text-[12px] font-medium text-gray-500">
                    Open order, add items
                  </span>
                ) : null}
              </span>
            </button>
          )
        })}
        {filtered.length === 0 ? (
          <p className="px-1 text-[13px] text-gray-500">No tables match that search.</p>
        ) : null}
      </div>
    </div>
  )
}
