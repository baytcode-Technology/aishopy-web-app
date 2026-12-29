import type { Store } from '@/core/types/store'

export type SubscriptionPlan = 'starter' | 'silver' | 'gold' | 'business' | 'enterprise'
export type PaidCheckoutPlan = 'silver' | 'gold'

export const FREE_PRODUCT_LIMIT = 20
export const FREE_ORDER_LIMIT = 50
export const GOLD_TRIAL_DAYS = 5

export const STARTER_FEATURES = [
  `${FREE_ORDER_LIMIT} orders / month`,
  `${FREE_PRODUCT_LIMIT} products`,
  'Basic store link',
  '1 user',
  'Accept local payments',
  'Order management',
] as const

export const SILVER_FEATURES = [
  'Unlimited orders',
  'Unlimited products',
  'WhatsApp inbox integration',
  'Instagram inbox integration',
  'Preset keyword replies',
  'Customer CRM & tags',
  'Custom domain',
  '6 staff accounts',
] as const

export const GOLD_FEATURES = [
  'Everything in Silver',
  'AI auto replies',
  'AI product recommendations',
  'WhatsApp marketing',
  '12 staff accounts',
  'Priority support',
] as const

export const BUSINESS_FEATURES = GOLD_FEATURES

export const ENTERPRISE_FEATURES = [
  'Dedicated account manager',
  'Custom plans & pricing',
] as const

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  starter: 'Starter',
  silver: 'Silver',
  gold: 'Gold',
  business: 'Business',
  enterprise: 'Enterprise',
}

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})/

export function normalizeSubscriptionDate(expiresAt: string): string {
  const match = DATE_ONLY_RE.exec(expiresAt.trim())
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`
  }

  const date = new Date(expiresAt)
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getSubscriptionExpiryEndMs(expiresAt: string): number {
  const [year, month, day] = normalizeSubscriptionDate(expiresAt).split('-').map(Number)
  return Date.UTC(year, month - 1, day, 23, 59, 59, 999)
}

export function getPlanLabel(plan: SubscriptionPlan): string {
  return PLAN_LABELS[plan]
}

export function isPaidPlan(plan: SubscriptionPlan): boolean {
  return plan === 'silver' || plan === 'gold' || plan === 'business' || plan === 'enterprise'
}

export function isAiPlan(plan: SubscriptionPlan): boolean {
  return plan === 'gold' || plan === 'business' || plan === 'enterprise'
}

export function isMarketingPlan(plan: SubscriptionPlan): boolean {
  return plan === 'gold' || plan === 'enterprise'
}

export function isPremiumPlan(plan: SubscriptionPlan): boolean {
  return isPaidPlan(plan)
}

export function isSubscriptionExpired(expiresAt: string | null | undefined): boolean {
  if (!expiresAt) return false
  return Date.now() > getSubscriptionExpiryEndMs(expiresAt)
}

function hasActivePlan(
  store: Pick<Store, 'subscription_plan' | 'subscription_expires_at'> | null | undefined,
  allowed: (plan: SubscriptionPlan) => boolean,
): boolean {
  if (!store) return false
  const plan = store.subscription_plan ?? 'starter'
  if (!allowed(plan)) return false
  if (plan === 'enterprise') return true
  return !isSubscriptionExpired(store.subscription_expires_at)
}

export function hasPremiumAccess(
  store: Pick<Store, 'subscription_plan' | 'subscription_expires_at'> | null | undefined,
): boolean {
  return hasActivePlan(store, isPaidPlan)
}

export function hasAiAccess(
  store: Pick<Store, 'subscription_plan' | 'subscription_expires_at'> | null | undefined,
): boolean {
  return hasActivePlan(store, isAiPlan)
}

export function hasMarketingAccess(
  store: Pick<Store, 'subscription_plan' | 'subscription_expires_at'> | null | undefined,
): boolean {
  return hasActivePlan(store, isMarketingPlan)
}

export function isIndiaStore(store: Pick<Store, 'country'> | null | undefined): boolean {
  return store?.country === 'India'
}

export function getPlanPriceLabel(
  plan: PaidCheckoutPlan,
  store: Pick<Store, 'country'> | null | undefined,
): string {
  if (plan === 'silver') return isIndiaStore(store) ? '₹699 / month' : '$14 / month'
  return isIndiaStore(store) ? '₹1499 / month' : '$30 / month'
}

export function getBusinessPriceLabel(store: Pick<Store, 'country'> | null | undefined): string {
  return getPlanPriceLabel('gold', store)
}

export function getGoldAfterTrialLabel(store: Pick<Store, 'country'> | null | undefined): string {
  return isIndiaStore(store) ? 'Then ₹1499/month' : 'Then $30/month'
}

export function getBusinessAfterTrialLabel(store: Pick<Store, 'country'> | null | undefined): string {
  return getGoldAfterTrialLabel(store)
}

export function getTrialContinueCopy(
  store: Pick<Store, 'country'> | null | undefined,
  apple: boolean,
): string {
  const price = isIndiaStore(store) ? '₹1499/month' : '$30/month'
  return apple
    ? `After 5 days, Apple charges ${price} unless you cancel.`
    : `No charge today. After 5 days, continue at ${price} on Gold, or choose Silver.`
}

export function getStorePlan(
  store: Pick<Store, 'subscription_plan'> | null | undefined,
): SubscriptionPlan {
  return store?.subscription_plan ?? 'starter'
}

export function isCurrentPlan(
  store: Pick<Store, 'subscription_plan' | 'subscription_expires_at'> | null | undefined,
  plan: SubscriptionPlan,
): boolean {
  if (!store) return plan === 'starter'
  const currentPlan = getStorePlan(store)
  if (currentPlan !== plan) return false
  if (plan === 'starter') return true
  return hasPremiumAccess(store)
}

export function formatSubscriptionExpiry(expiresAt: string | null | undefined): string | null {
  if (!expiresAt) return null

  const [year, month, day] = normalizeSubscriptionDate(expiresAt).split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export type ChatGateIcon = 'whatsapp' | 'instagram' | 'robot' | 'chart'

export const CHAT_GATE_FEATURES: readonly { icon: ChatGateIcon; label: string }[] = [
  { icon: 'whatsapp', label: 'WhatsApp inbox integration' },
  { icon: 'instagram', label: 'Instagram inbox integration' },
  { icon: 'robot', label: 'Preset replies on Silver, AI replies on Gold' },
  { icon: 'chart', label: 'AI product recommendations on Gold' },
]
