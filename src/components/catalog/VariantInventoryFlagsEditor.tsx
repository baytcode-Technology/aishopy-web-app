import { Switch } from '@/components/ui/Switch'

type Props = {
  markAsSold: boolean
  markAsNonInventory: boolean
  onMarkAsSoldChange: (value: boolean) => void
  onMarkAsNonInventoryChange: (value: boolean) => void
  disabled?: boolean
}

export function VariantInventoryFlagsEditor({
  markAsSold,
  markAsNonInventory,
  onMarkAsSoldChange,
  onMarkAsNonInventoryChange,
  disabled,
}: Props) {
  const trackInventory = !markAsNonInventory

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <span className="pr-3">
          <span className="block text-[13px] font-semibold text-ink">Mark as sold</span>
          <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
            This variant only — shows 0 stock. Offline orders still allowed.
          </span>
        </span>
        <Switch
          value={markAsSold}
          disabled={disabled}
          aria-label="Mark as sold"
          onValueChange={(value) => {
            onMarkAsSoldChange(value)
            if (value) onMarkAsNonInventoryChange(false)
          }}
        />
      </div>
      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <span className="pr-3">
          <span className="block text-[13px] font-semibold text-ink">Track inventory</span>
          <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
            This variant only — stock is reduced on checkout.
          </span>
        </span>
        <Switch
          value={trackInventory}
          disabled={disabled}
          aria-label="Track inventory"
          onTrack="primary"
          onValueChange={(value) => {
            onMarkAsNonInventoryChange(!value)
            if (!value) onMarkAsSoldChange(false)
          }}
        />
      </div>
    </div>
  )
}
