'use client'

import { CatalogHeader } from '@/components/catalog/CatalogHeader'
import { RazorpayCheckout, type RazorpayPaymentResult } from '@/components/payments/RazorpayCheckout'
import { PlanCard } from '@/components/subscription/PlanCard'
import { Button } from '@/components/ui/Button'
import { MenuIcon } from '@/components/ui/MenuIcons'
import { SubscriptionPlanCardsSkeleton } from '@/components/ui/Skeleton'
import {
  createSubscriptionCheckout,
  fetchSubscriptionPricing,
  isPaddleCheckout,
  startSubscriptionTrial,
  verifyPaddleSubscriptionPayment,
  verifySubscriptionPayment,
  type RazorpaySubscriptionCheckout,
  type SubscriptionPricingData,
} from '@/core/api/subscriptions'
import { getErrorMessage } from '@/core/lib/api-error'
import { PRIVACY_POLICY_URL, TERMS_OF_USE_URL } from '@/core/lib/support-contact'
import {
  GOLD_FEATURES,
  SILVER_FEATURES,
  STARTER_FEATURES,
  formatSubscriptionExpiry,
  getGoldAfterTrialLabel,
  getPlanPriceLabel,
  getTrialContinueCopy,
  getPlanLabel,
  getStorePlan,
  hasPremiumAccess,
  isCurrentPlan,
  type PaidCheckoutPlan,
  type SubscriptionPlan,
} from '@/core/lib/subscription'
import { useAuth } from '@/providers/auth-provider'
import { useStore } from '@/providers/store-provider'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function SubscriptionPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { store, refreshStore } = useStore()
  const [subscribing, setSubscribing] = useState(false)
  const [pricing, setPricing] = useState<SubscriptionPricingData | null>(null)
  const [pricingLoading, setPricingLoading] = useState(true)
  const searchParams = useSearchParams()
  const [checkoutSession, setCheckoutSession] = useState<RazorpaySubscriptionCheckout | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('starter')
  const [error, setError] = useState<string | null>(null)
  const premium = hasPremiumAccess(store)
  const currentPlan = getStorePlan(store)
  const expiryLabel = formatSubscriptionExpiry(store?.subscription_expires_at)
  const onSilverPlan = isCurrentPlan(store, 'silver')
  const onGoldPlan = isCurrentPlan(store, 'gold') || isCurrentPlan(store, 'business')
  const onStarterPlan = isCurrentPlan(store, 'starter')
  const checkoutPlan: PaidCheckoutPlan = selectedPlan === 'silver' ? 'silver' : 'gold'

  const trialOffer = !premium && Boolean(pricing?.trial_eligible)
  const silverPrice = getPlanPriceLabel('silver', store)
  const goldPrice = getPlanPriceLabel('gold', store)
  const goldTone = trialOffer ? ('trial-offer' as const) : ('default' as const)

  useEffect(() => {
    setSelectedPlan(currentPlan)
  }, [currentPlan, store?.id])

  useEffect(() => {
    if (premium || !store?.id) {
      setPricing(null)
      setPricingLoading(false)
      return
    }

    setPricingLoading(true)
    void fetchSubscriptionPricing(store.id)
      .then(setPricing)
      .catch(() => setPricing(null))
      .finally(() => setPricingLoading(false))
  }, [premium, store?.id])

  useEffect(() => {
    const checkoutId = Number(searchParams.get('paddle_checkout_id') ?? '')
    if (!Number.isFinite(checkoutId) || checkoutId <= 0) return

    let cancelled = false
    setSubscribing(true)
    void verifyPaddleSubscriptionPayment(checkoutId)
      .then(async () => {
        if (cancelled) return
        await refreshStore()
        router.replace('/subscription-success')
      })
      .catch((e) => {
        if (!cancelled) setError(getErrorMessage(e, 'Payment received but activation failed. Contact support.'))
      })
      .finally(() => {
        if (!cancelled) setSubscribing(false)
      })

    return () => {
      cancelled = true
    }
  }, [refreshStore, router, searchParams])

  const handleSubscribe = async () => {
    if (!store?.id) return
    setError(null)
    setSubscribing(true)
    try {
      if (checkoutPlan === 'gold' && pricing?.trial_eligible) {
        await startSubscriptionTrial(store.id)
        await refreshStore()
        router.replace('/subscription-success')
        return
      }
      const checkout = await createSubscriptionCheckout(store.id, checkoutPlan)
      if (isPaddleCheckout(checkout)) {
        window.location.assign(checkout.checkout_url)
        return
      }
      setCheckoutSession(checkout)
    } catch (e) {
      const message = e instanceof Error ? e.message : ''
      if (/cancel/i.test(message)) return
      setError(getErrorMessage(e, 'Could not start checkout'))
    } finally {
      setSubscribing(false)
    }
  }

  const handlePaymentSuccess = async (payment: RazorpayPaymentResult) => {
    if (!checkoutSession) return
    setSubscribing(true)
    setError(null)
    try {
      await verifySubscriptionPayment({
        checkout_id: checkoutSession.checkout_id,
        razorpay_order_id: payment.razorpay_order_id,
        razorpay_payment_id: payment.razorpay_payment_id,
        razorpay_signature: payment.razorpay_signature,
      })
      setCheckoutSession(null)
      await refreshStore()
      router.replace('/subscription-success')
    } catch (e) {
      setError(getErrorMessage(e, 'Payment received but activation failed. Contact support.'))
    } finally {
      setSubscribing(false)
    }
  }

  const subscribeLabel =
    checkoutPlan === 'gold' && pricing?.trial_eligible ? 'Start 5-day free trial' : 'Subscribe'
  const showPlanCards = premium || !pricingLoading

  return (
    <main className="min-h-full bg-gray-100">
      <CatalogHeader
        title="Subscription"
        subtitle={premium ? 'Your active plan' : 'Choose the plan that fits your store'}
        onBack={() => router.back()}
      />
      <div className="flex flex-col gap-5 px-5 pb-10 pt-2">
        {error ? <p className="text-sm text-[#E11D48]">{error}</p> : null}

        {premium ? (
          <div className="rounded-[28px] border-2 border-brand-green bg-[#E8F8EC] px-6 py-5 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-brand-green">
                  Active plan
                </p>
                <h2 className="text-2xl font-extrabold tracking-tight text-black">
                  {getPlanLabel(currentPlan)}
                </h2>
                {expiryLabel ? (
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-[#EF4444]">
                      <MenuIcon name="calendar" className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-[15px] font-semibold text-[#EF4444]">Valid until {expiryLabel}</p>
                  </div>
                ) : null}
                <p className="mt-2 text-[13px] leading-5 text-gray-500">
                  Your subscription stays active through the end of this date.
                </p>
              </div>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-green/15 text-brand-green">
                <MenuIcon name="check" className="h-[18px] w-[18px]" />
              </div>
            </div>
          </div>
        ) : store ? (
          <p className="text-[14px] leading-5 text-gray-500">
            Current plan: <span className="font-semibold text-ink">{getPlanLabel(currentPlan)}</span>
          </p>
        ) : null}

        {!showPlanCards ? (
          <SubscriptionPlanCardsSkeleton count={2} />
        ) : (
          <>
            {!premium ? (
              <PlanCard
                emoji="🆓"
                title="Starter"
                price="₹0 / month"
                features={STARTER_FEATURES}
                isCurrent={onStarterPlan}
                selected={selectedPlan === 'starter'}
                tone={onStarterPlan ? 'starter-limited' : 'default'}
                onPress={() => setSelectedPlan('starter')}
              />
            ) : null}

            <PlanCard
              emoji="🥈"
              title="Silver"
              price={silverPrice}
              subtitle="Inbox, storefront, and preset replies"
              features={SILVER_FEATURES}
              selected={selectedPlan === 'silver'}
              isCurrent={onSilverPlan}
              onPress={() => setSelectedPlan('silver')}
              footer={
                onSilverPlan || (!premium && selectedPlan === 'silver') ? (
                  <Button
                    label={onSilverPlan ? 'Renew Silver' : 'Subscribe to Silver'}
                    onClick={() => void handleSubscribe()}
                    loading={subscribing}
                  />
                ) : null
              }
            />

            <PlanCard
              emoji="🥇"
              title="Gold"
              price={goldPrice}
              subtitle={
                premium ? undefined : trialOffer ? getGoldAfterTrialLabel(store) : 'AI replies, marketing, and more staff'
              }
              features={GOLD_FEATURES}
              selected={selectedPlan === 'gold' || selectedPlan === 'business'}
              tone={goldTone}
              isCurrent={onGoldPlan}
              onPress={() => setSelectedPlan('gold')}
              footer={
                onGoldPlan || (!premium && (selectedPlan === 'gold' || selectedPlan === 'business' || selectedPlan === 'starter')) ? (
                  <Button
                    label={onGoldPlan ? 'Renew Gold' : subscribeLabel}
                    onClick={() => void handleSubscribe()}
                    loading={subscribing}
                  />
                ) : selectedPlan === 'gold' ? (
                  <Button
                    label="Upgrade to Gold"
                    onClick={() => void handleSubscribe()}
                    loading={subscribing}
                  />
                ) : null
              }
            />
          </>
        )}

        <div className="flex flex-col gap-3 px-1">
          {trialOffer ? (
            <p className="text-[13px] leading-5 text-gray-500">{getTrialContinueCopy(store, false)}</p>
          ) : null}
          <p className="text-[13px] leading-5 text-gray-500">
            Subscription: AiShopy {checkoutPlan === 'silver' ? 'Silver' : 'Gold'}. Length: 1 month. Price:{' '}
            {checkoutPlan === 'silver' ? silverPrice : goldPrice}.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <a
              href={PRIVACY_POLICY_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[14px] font-semibold text-brand-primary underline"
            >
              Privacy Policy
            </a>
            <a
              href={TERMS_OF_USE_URL}
              target="_blank"
              rel="noreferrer"
              className="text-[14px] font-semibold text-brand-primary underline"
            >
              Terms of Use
            </a>
            <button
              type="button"
              onClick={() => router.push('/ai-privacy')}
              className="text-[14px] font-semibold text-brand-primary underline"
            >
              AI & data privacy
            </button>
          </div>
        </div>
      </div>

      <RazorpayCheckout
        open={checkoutSession !== null}
        checkout={
          checkoutSession
            ? {
                key_id: checkoutSession.key_id,
                order_id: checkoutSession.order_id,
                amount: checkoutSession.amount,
                currency: checkoutSession.currency,
                store_name: checkoutSession.store_name,
              }
            : null
        }
        customerEmail={user?.email}
        customerPhone={store?.whatsapp_number ?? undefined}
        customerName={store?.name}
        description={`${checkoutPlan === 'silver' ? 'Silver' : 'Gold'} plan — 1 month`}
        onSuccess={(payment) => void handlePaymentSuccess(payment)}
        onDismiss={() => setCheckoutSession(null)}
      />
    </main>
  )
}
