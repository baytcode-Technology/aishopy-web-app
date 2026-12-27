import { authenticatedFetch } from '@/core/api/client'
import { endpoints } from '@/core/api/endpoints'

export type StoreTable = {
  id: number
  store_id: number
  name: string
  sort_order: number
  is_active: boolean
  open_order_id?: number | null
}

export async function fetchTables(storeId: number): Promise<StoreTable[]> {
  const qs = new URLSearchParams({ store_id: String(storeId) })
  const res = await authenticatedFetch<{ data: { tables: StoreTable[] } }>(
    `${endpoints.tables}?${qs.toString()}`,
  )
  return res.data.tables
}

/** Adds every table or none. */
export async function createTables(storeId: number, names: string[]): Promise<StoreTable[]> {
  const res = await authenticatedFetch<{ data: { tables: StoreTable[] } }>(
    `${endpoints.tables}/bulk`,
    {
      method: 'POST',
      body: JSON.stringify({ store_id: storeId, names }),
    },
  )
  return res.data.tables
}

export async function deleteTable(storeId: number, tableId: number): Promise<void> {
  const qs = new URLSearchParams({ store_id: String(storeId) })
  await authenticatedFetch(`${endpoints.tables}/${tableId}?${qs.toString()}`, {
    method: 'DELETE',
  })
}

export async function updateTable(
  storeId: number,
  tableId: number,
  patch: { name?: string; is_active?: boolean },
): Promise<StoreTable> {
  const res = await authenticatedFetch<{ data: { table: StoreTable } }>(
    `${endpoints.tables}/${tableId}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ store_id: storeId, ...patch }),
    },
  )
  return res.data.table
}
