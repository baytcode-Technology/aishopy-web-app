'use client'

import { verifyPaddleSubscriptionPayment } from '@/core/api/subscriptions'
import { getErrorMessage } from '@/core/lib/api-error'
import { getAccessToken } from '@/platform/auth-storage'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function PaddleCompletePage() {
  const router = useRouter()
  const [message, setMessage] = useState('Confirming payment…')

  useEffect(() => {
    const checkoutId = Number(new URLSearchParams(window.location.search).get('checkout_id') ?? '')
    if (!Number.isFinite(checkoutId) || checkoutId <= 0) {
      setMessage('This payment return is missing checkout details.')
      return
    }

    let cancelled = false
    void getAccessToken()
      .then(async (token) => {
        if (!token) {
          if (!cancelled) setMessage('Payment complete. You can return to AiShopy.')
          return
        }
        await verifyPaddleSubscriptionPayment(checkoutId)
        if (!cancelled) router.replace('/subscription-success')
      })
      .catch((error) => {
        if (!cancelled) {
          setMessage(getErrorMessage(error, 'Payment received but activation failed. Contact support.'))
        }
      })

    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-6">
      <p className="text-center text-[15px] text-gray-700">{message}</p>
    </main>
  )
}
