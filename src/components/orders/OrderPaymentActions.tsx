'use client'

import { Button } from '@/components/ui/Button'
import type { Order } from '@/core/types/order'
import { useAppTheme } from '@/providers/theme-provider'

type PaymentInfo = {
  provider: string
  status: string
} | null

type Props = {
  order: Order
  payment: PaymentInfo
  saving?: boolean
  onConfirmPayment: () => void
}

export function OrderPaymentActions({ order, payment, saving, onConfirmPayment }: Props) {
  const { isDark } = useAppTheme()
  const awaitingUpi =
    payment?.provider === 'upi_manual' &&
    order.payment_status === 'confirming' &&
    order.order_status !== 'cancelled'

  const awaitingCod =
    payment?.provider === 'manual' &&
    order.payment_status === 'pending' &&
    order.order_status !== 'cancelled'

  if (!awaitingUpi && !awaitingCod) return null

  return (
    <div
      className={`flex flex-col gap-3 rounded-2xl border px-4 py-4 ${
        isDark ? 'border-[#6B5424] bg-[#2A2114]' : 'border-amber-200 bg-amber-50'
      }`}
    >
      <p className={`text-[15px] font-semibold ${isDark ? 'text-[#FDE68A]' : 'text-ink'}`}>
        {awaitingUpi ? 'Awaiting UPI payment' : 'Cash on delivery'}
      </p>
      <p className={`text-[14px] leading-5 ${isDark ? 'text-[#E7E5E4]' : 'text-gray-600'}`}>
        {awaitingUpi
          ? 'Confirm this order after you receive the UPI transfer from the customer.'
          : 'Mark payment received after you or your delivery partner collects cash.'}
      </p>
      <Button
        label={awaitingUpi ? 'Confirm UPI received' : 'Mark payment received'}
        loading={saving}
        onClick={onConfirmPayment}
      />
    </div>
  )
}
