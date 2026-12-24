'use client'

import { useEffect, useState } from 'react'

type PaddleCheckoutEvent = {
  name?: string
}

type PaddleGlobal = {
  Environment: { set: (environment: 'sandbox' | 'production') => void }
  Initialize: (options: {
    token: string
    eventCallback?: (event: PaddleCheckoutEvent) => void
  }) => void
  Checkout: {
    open: (options: { transactionId: string }) => void
  }
}

declare global {
  interface Window {
    Paddle?: PaddleGlobal
  }
}

function loadPaddleScript(): Promise<void> {
  if (window.Paddle) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-paddle="v2"]')
    if (existing) {
      existing.addEventListener('load', () => resolve())
      existing.addEventListener('error', () => reject(new Error('Could not load Paddle')))
      return
    }

    const script = document.createElement('script')
    script.src = 'https://cdn.paddle.com/paddle/v2/paddle.js'
    script.async = true
    script.dataset.paddle = 'v2'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load Paddle'))
    document.body.appendChild(script)
  })
}

export default function PaddlePayPage() {
  const [message, setMessage] = useState('Opening checkout…')

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const transactionId = params.get('_ptxn')
    const checkoutId = params.get('checkout_id')
    const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim()
    const environment =
      process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === 'live' ? 'production' : 'sandbox'

    if (!transactionId || !checkoutId) {
      setMessage('This checkout link is missing payment details.')
      return
    }
    if (!token) {
      setMessage('Paddle checkout is not configured.')
      return
    }

    let cancelled = false
    void loadPaddleScript()
      .then(() => {
        if (cancelled || !window.Paddle) return
        if (environment === 'sandbox') window.Paddle.Environment.set('sandbox')
        window.Paddle.Initialize({
          token,
          eventCallback: (event) => {
            if (event.name === 'checkout.completed') {
              window.location.replace(`/paddle-complete?checkout_id=${encodeURIComponent(checkoutId)}`)
            }
            if (event.name === 'checkout.closed') {
              setMessage('Checkout closed. You can return to the subscription page.')
            }
          },
        })
        window.Paddle.Checkout.open({ transactionId })
      })
      .catch(() => {
        if (!cancelled) setMessage('Could not open Paddle checkout.')
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-6">
      <p className="text-center text-[15px] text-gray-700">{message}</p>
    </main>
  )
}
