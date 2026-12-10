import { Input } from '@/components/ui/Input'
import { Switch } from '@/components/ui/Switch'

type Props = {
  enabled: boolean
  count: string
  onEnabledChange: (value: boolean) => void
  onCountChange: (value: string) => void
  disabled?: boolean
}

export function CustomerPhotoCountEditor({
  enabled,
  count,
  onEnabledChange,
  onCountChange,
  disabled,
}: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
        <span className="pr-3">
          <span className="block text-[13px] font-semibold text-ink">Customer must send photos</span>
          <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
            Website checkout asks for this many photos per item.
          </span>
        </span>
        <Switch
          value={enabled}
          onValueChange={onEnabledChange}
          disabled={disabled}
          aria-label="Customer must send photos"
        />
      </div>
      {enabled ? (
        <Input
          label="Photos per item"
          value={count}
          onChange={(event) => onCountChange(event.target.value)}
          inputMode="numeric"
          placeholder="1–6"
        />
      ) : null}
    </div>
  )
}

/** 0 when off. -1 when the number is outside 1–6. */
export function resolveCustomerPhotoCount(enabled: boolean, count: string): number {
  if (!enabled) return 0
  const parsed = Number(count.trim())
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 6) return -1
  return parsed
}
