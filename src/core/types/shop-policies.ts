export type ShopPolicies = {
  has_physical_store: boolean
  address: string | null
  hours: string | null
  default_delivery_business_days: number | null
  delivery_fee: number | null
  free_delivery_above: number | null
  same_day_delivery: boolean
  next_day_delivery: boolean
  service_area: string | null
  return_days: number | null
  returns_allowed: boolean | null
  exchange_allowed: boolean
  refund_days_after_cancel: number | null
  return_note: string | null
  current_offer_note: string | null
  pickup_note: string | null
  courier_tracking: boolean
  customer_whatsapp: string | null
  dine_in_enabled: boolean
  dine_in_note: string | null
  pickup_enabled: boolean
  local_delivery_enabled: boolean
  store_lat: number | null
  store_lng: number | null
  local_delivery_radius_km: number | null
  local_delivery_fee: number | null
  local_free_delivery_above: number | null
  local_delivery_note: string | null
}

export const EMPTY_SHOP_POLICIES: ShopPolicies = {
  has_physical_store: false,
  address: null,
  hours: null,
  default_delivery_business_days: null,
  delivery_fee: null,
  free_delivery_above: null,
  same_day_delivery: false,
  next_day_delivery: false,
  service_area: null,
  return_days: null,
  returns_allowed: null,
  exchange_allowed: false,
  refund_days_after_cancel: null,
  return_note: null,
  current_offer_note: null,
  pickup_note: null,
  courier_tracking: false,
  customer_whatsapp: null,
  dine_in_enabled: false,
  dine_in_note: null,
  pickup_enabled: false,
  local_delivery_enabled: false,
  store_lat: null,
  store_lng: null,
  local_delivery_radius_km: null,
  local_delivery_fee: null,
  local_free_delivery_above: null,
  local_delivery_note: null,
}

export function parseShopPolicies(raw: unknown): ShopPolicies {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ...EMPTY_SHOP_POLICIES }
  const record = raw as Record<string, unknown>
  const num = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value)
      ? value
      : typeof value === 'string' && value.trim() && Number.isFinite(Number(value))
        ? Number(value)
        : null
  const str = (value: unknown) =>
    typeof value === 'string' && value.trim() ? value.trim() : null
  const whatsapp = (value: unknown) => {
    if (typeof value !== 'string' && typeof value !== 'number') return null
    const digits = String(value).replace(/\D/g, '')
    return /^\d{8,15}$/.test(digits) ? digits : null
  }
  const lat = num(record.store_lat)
  const lng = num(record.store_lng)
  const radius = num(record.local_delivery_radius_km)
  return {
    has_physical_store: record.has_physical_store === true,
    address: str(record.address),
    hours: str(record.hours),
    default_delivery_business_days: num(record.default_delivery_business_days),
    delivery_fee: num(record.delivery_fee),
    free_delivery_above: num(record.free_delivery_above),
    same_day_delivery: record.same_day_delivery === true,
    next_day_delivery: record.next_day_delivery === true,
    service_area: str(record.service_area),
    return_days: num(record.return_days),
    returns_allowed:
      record.returns_allowed === true ? true : record.returns_allowed === false ? false : null,
    exchange_allowed: record.exchange_allowed === true,
    refund_days_after_cancel: num(record.refund_days_after_cancel),
    return_note: str(record.return_note),
    current_offer_note: str(record.current_offer_note),
    pickup_note: str(record.pickup_note),
    courier_tracking: record.courier_tracking === true,
    customer_whatsapp: whatsapp(record.customer_whatsapp),
    dine_in_enabled: record.dine_in_enabled === true,
    dine_in_note: str(record.dine_in_note),
    pickup_enabled: record.pickup_enabled === true,
    local_delivery_enabled: record.local_delivery_enabled === true,
    store_lat: lat != null && lat >= -90 && lat <= 90 ? lat : null,
    store_lng: lng != null && lng >= -180 && lng <= 180 ? lng : null,
    local_delivery_radius_km: radius != null && radius > 0 ? radius : null,
    local_delivery_fee: num(record.local_delivery_fee),
    local_free_delivery_above: num(record.local_free_delivery_above),
    local_delivery_note: str(record.local_delivery_note),
  }
}
