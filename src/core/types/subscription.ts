export type RazorpaySubscriptionCheckout = {
  provider?: 'razorpay'
  checkout_id: number
  key_id: string
  order_id: string
  amount: number
  currency: string
  plan: 'silver' | 'gold' | 'business'
  store_name: string
  is_trial: boolean
  regular_amount: number
}

export type PaddleSubscriptionCheckout = {
  provider: 'paddle'
  checkout_id: number
  checkout_url: string
  amount: number
  currency: string
  plan: 'silver' | 'gold' | 'business'
  store_name: string
  is_trial: boolean
  regular_amount: number
}

export type SubscriptionCheckoutData =
  | RazorpaySubscriptionCheckout
  | PaddleSubscriptionCheckout

export function isPaddleCheckout(
  checkout: SubscriptionCheckoutData,
): checkout is PaddleSubscriptionCheckout {
  return checkout.provider === 'paddle'
}

export type SubscriptionPlanQuote = {
  plan: 'silver' | 'gold'
  trial_eligible: boolean
  currency: 'INR' | 'USD'
  charge_amount: number
  charge_minor_units: number
  regular_amount: number
  regular_minor_units: number
  is_trial: boolean
  price_label: string
  compare_at_label: string
}

export type SubscriptionPricingData = SubscriptionPlanQuote & {
  trial_days?: number
  checkout_provider?: 'razorpay' | 'paddle'
  plans?: {
    silver: SubscriptionPlanQuote
    gold: SubscriptionPlanQuote
  }
}

export type CreateSubscriptionCheckoutResponse = {
  success: boolean
  message: string
  data: SubscriptionCheckoutData
}

export type VerifySubscriptionPaymentPayload = {
  checkout_id: number
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

export type VerifySubscriptionPaymentResponse = {
  success: boolean
  message: string
  data: {
    store: {
      subscription_plan: string
      subscription_expires_at: string | null
    }
    subscription_plan: string
    subscription_expires_at: string | null
  }
}
