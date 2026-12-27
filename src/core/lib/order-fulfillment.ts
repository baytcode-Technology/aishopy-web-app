import type { Order } from '@/core/types/order'

export type OrderFulfillmentType = NonNullable<Order['fulfillment_type']>

export function getFulfillmentTypeLabel(
  type: Order['fulfillment_type'] | string | null | undefined,
): string | null {
  if (type === 'dine_in') return 'Dine-in'
  if (type === 'pickup') return 'Pickup'
  if (type === 'local_delivery') return 'Local delivery'
  if (type === 'courier') return 'Courier'
  return null
}

export function getOrderTableLabel(
  order: Pick<Order, 'shipping_address'>,
): string | null {
  const address = order.shipping_address
  if (!address || typeof address !== 'object') return null
  const tableNumber = (address as { table_number?: unknown }).table_number
  if (typeof tableNumber !== 'string') return null
  const trimmed = tableNumber.trim()
  return trimmed || null
}

function formatPromisedBy(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export function getFulfillmentHint(
  order: Pick<
    Order,
    'fulfillment_type' | 'shipping_address' | 'promised_by' | 'tracking_number'
  >,
): string | null {
  if (order.fulfillment_type === 'dine_in') {
    const table = getOrderTableLabel(order)
    return table ? `Table ${table}` : null
  }
  if (order.fulfillment_type === 'pickup' && order.promised_by) {
    return `Pickup ${formatPromisedBy(order.promised_by)}`
  }
  if (order.fulfillment_type === 'courier') {
    const tracking = order.tracking_number?.trim()
    return tracking ? tracking : 'Tracking later'
  }
  if (order.fulfillment_type === 'local_delivery') {
    return 'Nearby delivery'
  }
  return null
}
