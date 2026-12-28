import type { ShopPolicies } from '@/core/types/shop-policies'
import type { Order } from '@/core/types/order'

export type OrderFulfillmentChip = 'delivery' | 'dine' | 'pickup'

export const ORDER_FULFILLMENT_CHIPS: { id: OrderFulfillmentChip; label: string }[] = [
  { id: 'delivery', label: 'Delivery' },
  { id: 'dine', label: 'Dine' },
  { id: 'pickup', label: 'Pickup' },
]

export function orderMatchesFulfillmentChip(
  order: Pick<Order, 'fulfillment_type'>,
  chip: OrderFulfillmentChip,
): boolean {
  const type = order.fulfillment_type
  if (chip === 'dine') return type === 'dine_in'
  if (chip === 'pickup') return type === 'pickup'
  return type === 'local_delivery' || type === 'courier' || type == null
}

export function visibleOrderFulfillmentChips(
  policies: ShopPolicies,
  orders: Pick<Order, 'fulfillment_type'>[],
): OrderFulfillmentChip[] {
  const hasDeliveryOrders = orders.some((order) =>
    orderMatchesFulfillmentChip(order, 'delivery'),
  )
  const catalogShipping =
    !policies.pickup_enabled && !policies.dine_in_enabled && !policies.local_delivery_enabled

  const visible: OrderFulfillmentChip[] = []
  if (
    policies.local_delivery_enabled ||
    policies.courier_tracking ||
    hasDeliveryOrders ||
    catalogShipping
  ) {
    visible.push('delivery')
  }
  if (policies.dine_in_enabled) visible.push('dine')
  if (policies.pickup_enabled) visible.push('pickup')
  return visible
}
