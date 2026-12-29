import { authenticatedFetch } from '@/core/api/client'
import { endpoints } from '@/core/api/endpoints'
import { storeIdQuery } from '@/core/api/stores'
import type {
  CreateSubscriptionCheckoutResponse,
  RazorpaySubscriptionCheckout,
  SubscriptionCheckoutData,
  SubscriptionPricingData,
  VerifySubscriptionPaymentPayload,
  VerifySubscriptionPaymentResponse,
} from '@/core/types/subscription'

export { isPaddleCheckout } from '@/core/types/subscription'
export type {
  RazorpaySubscriptionCheckout,
  SubscriptionCheckoutData,
  SubscriptionPricingData,
  VerifySubscriptionPaymentPayload,
  VerifySubscriptionPaymentResponse,
}

export async function fetchSubscriptionPricing(storeId: number): Promise<SubscriptionPricingData> {
  const res = await authenticatedFetch<{
    success: boolean
    data: SubscriptionPricingData
  }>(`${endpoints.subscriptionsPricing}${storeIdQuery(storeId)}`)
  return res.data
}

export async function startSubscriptionTrial(storeId: number): Promise<{
  started: boolean
  subscription_expires_at: string | null
}> {
  const res = await authenticatedFetch<{
    success: boolean
    data: { started: boolean; subscription_expires_at: string | null }
  }>(`${endpoints.subscriptionsTrial}${storeIdQuery(storeId)}`, { method: 'POST' })
  return res.data
}

export async function createSubscriptionCheckout(
  storeId: number,
  plan: 'silver' | 'gold' = 'gold',
): Promise<SubscriptionCheckoutData> {
  const res = await authenticatedFetch<CreateSubscriptionCheckoutResponse>(
    `${endpoints.subscriptionsCheckout}${storeIdQuery(storeId)}&plan=${plan}`,
    { method: 'POST' },
  )
  return res.data
}

export async function verifyPaddleSubscriptionPayment(
  checkoutId: number,
): Promise<VerifySubscriptionPaymentResponse['data']> {
  const res = await authenticatedFetch<VerifySubscriptionPaymentResponse>(
    endpoints.subscriptionsPaddleVerify,
    {
      method: 'POST',
      body: JSON.stringify({ checkout_id: checkoutId }),
    },
  )
  return res.data
}

export async function verifySubscriptionPayment(
  payload: VerifySubscriptionPaymentPayload,
): Promise<VerifySubscriptionPaymentResponse['data']> {
  const res = await authenticatedFetch<VerifySubscriptionPaymentResponse>(
    endpoints.subscriptionsVerify,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
  )
  return res.data
}
