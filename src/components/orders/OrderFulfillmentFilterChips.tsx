'use client'

import {
  ORDER_FULFILLMENT_CHIPS,
  type OrderFulfillmentChip,
} from '@/core/lib/order-fulfillment-filter'

type Props = {
  visible: OrderFulfillmentChip[]
  selected: OrderFulfillmentChip[]
  onToggle: (chip: OrderFulfillmentChip) => void
}

export function OrderFulfillmentFilterChips({ visible, selected, onToggle }: Props) {
  if (visible.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pb-2">
      {ORDER_FULFILLMENT_CHIPS.filter((chip) => visible.includes(chip.id)).map((chip) => {
        const active = selected.includes(chip.id)
        return (
          <button
            key={chip.id}
            type="button"
            aria-pressed={active}
            onClick={() => onToggle(chip.id)}
            className={`h-8 rounded-full border px-3.5 text-[12px] font-semibold ${
              active
                ? 'border-ink bg-ink text-surface'
                : 'border-gray-200 bg-gray-50 text-gray-600'
            }`}
          >
            {chip.label}
          </button>
        )
      })}
    </div>
  )
}
