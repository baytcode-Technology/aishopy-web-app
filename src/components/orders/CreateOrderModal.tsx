'use client'

import { OrderCartLine } from '@/components/orders/order-create/OrderCartLine'
import { OrderCustomerPickerModal } from '@/components/orders/order-create/OrderCustomerPickerModal'
import { OrderProductPickerBody } from '@/components/orders/order-create/OrderProductPickerBody'
import { OrderVariantPickerBody } from '@/components/orders/order-create/OrderVariantPickerBody'
import { TablePicker } from '@/components/orders/order-create/TablePicker'
import {
  cartLineKey,
  type CartLine,
  unitPrice,
} from '@/components/orders/order-create/types'
import { MapPinPicker } from '@/components/store/MapPinPicker'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { createOrder } from '@/core/api/orders'
import { fetchProduct, fetchProducts } from '@/core/api/products'
import { fetchTables, type StoreTable } from '@/core/api/tables'
import { getErrorMessage } from '@/core/lib/api-error'
import { customerDisplayName, customerDisplayPhone } from '@/core/lib/customer-display'
import { formatMoney } from '@/core/lib/format-money'
import { getProductStatus } from '@/core/lib/product-status'
import type { Customer } from '@/core/types/customer'
import type { Product, ProductVariant } from '@/core/types/product'
import type { ShopPolicies } from '@/core/types/shop-policies'
import { useCallback, useEffect, useMemo, useState } from 'react'

type Props = {
  open: boolean
  storeId: number
  currency?: string
  policies?: ShopPolicies | null
  onClose: () => void
  onCreated: () => void
}

type OrderModalStep = 'cart' | 'products' | 'variants' | 'fulfillment' | 'details'
/** `direct` is the plain POS checkout used when a store has no order types turned on. */
type FulfillmentChoice = 'direct' | 'dine_in' | 'pickup' | 'local_delivery' | 'courier'

export function CreateOrderModal({ open, storeId, currency, policies, onClose, onCreated }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [cart, setCart] = useState<CartLine[]>([])
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const [step, setStep] = useState<OrderModalStep>('cart')
  const [customerPickerOpen, setCustomerPickerOpen] = useState(false)
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null)
  const [pendingVariants, setPendingVariants] = useState<ProductVariant[]>([])
  const [variantsLoading, setVariantsLoading] = useState(false)
  const [fulfillment, setFulfillment] = useState<FulfillmentChoice>('direct')
  const [tables, setTables] = useState<StoreTable[]>([])
  const [tablesReady, setTablesReady] = useState(false)
  const [tableId, setTableId] = useState<number | null>(null)
  const [guestName, setGuestName] = useState('')
  const [guestPhone, setGuestPhone] = useState('')
  const [landmark, setLandmark] = useState('')
  const [pinLat, setPinLat] = useState<number | null>(null)
  const [pinLng, setPinLng] = useState<number | null>(null)
  const [courierAddress, setCourierAddress] = useState('')
  const [courierCity, setCourierCity] = useState('')
  const [courierDistrict, setCourierDistrict] = useState('')
  const [courierState, setCourierState] = useState('')
  const [courierPostcode, setCourierPostcode] = useState('')

  const extraModes = Boolean(
    policies?.dine_in_enabled || policies?.pickup_enabled || policies?.local_delivery_enabled,
  )
  const deliveryChoice: FulfillmentChoice = policies?.local_delivery_enabled
    ? 'local_delivery'
    : 'courier'

  useEffect(() => {
    if (!open || !storeId) return
    setProductsLoading(true)
    fetchProducts(storeId)
      .then((res) =>
        setProducts(res.data.products.filter((p) => getProductStatus(p) === 'active')),
      )
      .catch((e) => setNotice(getErrorMessage(e, 'Could not load products')))
      .finally(() => setProductsLoading(false))
    if (policies?.dine_in_enabled) {
      setTablesReady(false)
      void fetchTables(storeId)
        .then((rows) => setTables(rows.filter((table) => table.is_active)))
        .catch(() => setTables([]))
        .finally(() => setTablesReady(true))
    } else {
      setTables([])
      setTablesReady(true)
    }
  }, [open, storeId, policies?.dine_in_enabled])

  const reset = useCallback(() => {
    setCart([])
    setCustomer(null)
    setStep('cart')
    setCustomerPickerOpen(false)
    setPendingProduct(null)
    setPendingVariants([])
    setVariantsLoading(false)
    setNotice(null)
    setFulfillment('direct')
    setTableId(null)
    setGuestName('')
    setGuestPhone('')
    setLandmark('')
    setPinLat(null)
    setPinLng(null)
    setCourierAddress('')
    setCourierCity('')
    setCourierDistrict('')
    setCourierState('')
    setCourierPostcode('')
  }, [])

  const handleClose = () => {
    reset()
    onClose()
  }

  const handleSheetClose = () => {
    if (step === 'variants') {
      setStep('products')
      setPendingProduct(null)
      setPendingVariants([])
      return
    }
    if (step === 'products') {
      setStep('cart')
      return
    }
    if (step === 'details') {
      setStep('fulfillment')
      return
    }
    if (step === 'fulfillment') {
      setStep('cart')
      return
    }
    handleClose()
  }

  const addToCart = (product: Product, variant: ProductVariant | null) => {
    const key = cartLineKey(product.id, variant?.id ?? null)
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key)
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + 1 } : l))
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity: 1,
          product,
          variant,
        },
      ]
    })
    setStep('cart')
    setPendingProduct(null)
    setPendingVariants([])
    setVariantsLoading(false)
  }

  const handleProductSelect = async (product: Product) => {
    if (variantsLoading) return
    setPendingProduct(product)
    setVariantsLoading(true)
    setNotice(null)
    try {
      const res = await fetchProduct(product.id, storeId)
      const active = res.data.variants.filter((v) => v.is_active)
      if (active.length > 0) {
        setPendingVariants(active)
        setStep('variants')
      } else {
        addToCart(product, null)
      }
    } catch (e) {
      setNotice(getErrorMessage(e, 'Could not load product'))
      setPendingProduct(null)
    } finally {
      setVariantsLoading(false)
    }
  }

  const updateQuantity = (key: string, quantity: number) => {
    setCart((prev) => prev.map((l) => (l.key === key ? { ...l, quantity: Math.max(1, quantity) } : l)))
  }

  const removeLine = (key: string) => {
    setCart((prev) => prev.filter((l) => l.key !== key))
  }

  const subtotal = useMemo(
    () => cart.reduce((sum, l) => sum + unitPrice(l.product, l.variant) * l.quantity, 0),
    [cart],
  )

  const taxAmount = 0
  const total = subtotal

  const submitOrder = async (choice: FulfillmentChoice) => {
    if (cart.length === 0) {
      setNotice('Add at least one item')
      return
    }

    const items = cart.map((l) => ({
      product_id: l.productId,
      quantity: l.quantity,
      ...(l.variantId ? { variant_id: l.variantId } : {}),
    }))

    const phone = (guestPhone || (customer ? customerDisplayPhone(customer) : '') || '').replace(/\D/g, '')
    const name = guestName.trim() || customer?.name?.trim() || ''

    if ((choice === 'local_delivery' || choice === 'courier') && !name) {
      setNotice('Name is required')
      return
    }
    if ((choice === 'local_delivery' || choice === 'courier') && phone.length < 8) {
      setNotice('Phone number is required')
      return
    }
    if (choice === 'pickup' && phone.length > 0 && phone.length < 8) {
      setNotice('Enter a valid phone number or leave it blank')
      return
    }
    if (choice === 'local_delivery' && (!landmark.trim() || pinLat == null || pinLng == null)) {
      setNotice('Landmark and map pin are required')
      return
    }
    if (
      choice === 'courier' &&
      (!courierAddress.trim() || !courierCity.trim() || !courierDistrict.trim() || !courierState.trim() || courierPostcode.trim().length < 6)
    ) {
      setNotice('Enter the full delivery address')
      return
    }

    setCheckoutLoading(true)
    setNotice(null)
    try {
      await createOrder({
        store_id: storeId,
        items,
        payment_method: 'cod',
        offline: true,
        ...(choice !== 'direct' ? { fulfillment_type: choice } : {}),
        ...(choice === 'dine_in' && tableId ? { table_id: tableId } : {}),
        ...(customer ? { customer_id: customer.id } : {}),
        ...(phone.length >= 8 ? { whatsapp_number: phone } : {}),
        ...(name ? { name } : {}),
        shipping_address: {
          ...(name ? { name } : {}),
          ...(phone ? { phone_number: phone, whatsapp_number: phone } : {}),
          ...(choice === 'local_delivery'
            ? { landmark: landmark.trim(), lat: pinLat ?? undefined, lng: pinLng ?? undefined }
            : {}),
          ...(choice === 'courier'
            ? {
                address: courierAddress.trim(),
                city: courierCity.trim(),
                district: courierDistrict.trim(),
                state: courierState.trim(),
                postcode: courierPostcode.trim(),
              }
            : {}),
        },
      })
      reset()
      onCreated()
      onClose()
    } catch (e) {
      setNotice(getErrorMessage(e, 'Could not create order'))
    } finally {
      setCheckoutLoading(false)
    }
  }

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setNotice('Add at least one item')
      return
    }
    if (extraModes) {
      setStep('fulfillment')
      return
    }
    await submitOrder('direct')
  }

  const modalTitle =
    step === 'cart'
      ? 'Create order'
      : step === 'products'
        ? 'Products'
        : step === 'fulfillment'
          ? 'Order type'
          : step === 'details'
            ? 'Order details'
            : (pendingProduct?.name ?? 'Choose variant')
  const modalSubtitle = step === 'variants' ? 'Select a variant to add' : undefined

  const modeButtons: Array<{ id: FulfillmentChoice; label: string; show: boolean }> = [
    { id: 'dine_in', label: 'Dine-in', show: Boolean(policies?.dine_in_enabled) },
    { id: 'pickup', label: 'Pickup', show: Boolean(policies?.pickup_enabled) },
    { id: deliveryChoice, label: 'Delivery', show: extraModes },
  ]

  return (
    <>
      <Modal
        open={open && !customerPickerOpen}
        title={modalTitle}
        subtitle={modalSubtitle}
        onClose={handleSheetClose}
        footer={
          step === 'cart' ? (
            <div className="flex flex-col gap-2">
              {notice ? <p className="text-center text-[13px] font-medium text-[#E11D48]">{notice}</p> : null}
              <Button
                label={`Checkout · ${formatMoney(total, currency)}`}
                loading={checkoutLoading}
                disabled={cart.length === 0}
                onClick={() => void handleCheckout()}
                className="border-ink bg-ink"
              />
            </div>
          ) : step === 'details' ? (
            <div className="flex flex-col gap-2">
              {notice ? <p className="text-center text-[13px] font-medium text-[#E11D48]">{notice}</p> : null}
              <Button
                label={`Place order · ${formatMoney(total, currency)}`}
                loading={checkoutLoading}
                onClick={() => void submitOrder(fulfillment)}
                className="border-ink bg-ink"
              />
            </div>
          ) : undefined
        }
      >
        {step === 'cart' ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-surface py-3.5"
              onClick={() => setStep('products')}
            >
              <span className="text-lg text-ink">+</span>
              <span className="text-[15px] font-semibold text-ink">Add item</span>
            </button>

            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gray-100 py-3"
              onClick={() => setCustomerPickerOpen(true)}
            >
              <span className="text-[14px] font-semibold text-ink">Add customer</span>
            </button>

            {customer ? (
              <div className="flex items-center rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => setCustomerPickerOpen(true)}
                >
                  <p className="truncate text-[14px] font-semibold text-ink">{customerDisplayName(customer)}</p>
                  {customerDisplayPhone(customer) || customer.email ? (
                    <p className="mt-0.5 truncate text-[13px] text-gray-500">
                      {customerDisplayPhone(customer) ?? customer.email}
                    </p>
                  ) : null}
                </button>
                <button type="button" onClick={() => setCustomer(null)} className="p-1 text-sm font-bold text-gray-400">
                  ✕
                </button>
              </div>
            ) : null}

            {cart.length > 0 ? (
              <div>
                {cart.map((line) => (
                  <OrderCartLine
                    key={line.key}
                    line={line}
                    currency={currency}
                    onQuantityChange={(q) => updateQuantity(line.key, q)}
                    onRemove={() => removeLine(line.key)}
                  />
                ))}

                <div className="mt-1 flex flex-col gap-2 border-t border-gray-200 pt-4">
                  <div className="flex justify-between">
                    <span className="text-[14px] text-gray-500">Items total</span>
                    <span className="text-[14px] text-ink">{formatMoney(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[14px] text-gray-500">Subtotal (incl. tax)</span>
                    <span className="text-[14px] text-ink">{formatMoney(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[14px] text-gray-500">Tax (0%)</span>
                    <span className="text-[14px] text-ink">{formatMoney(taxAmount, currency)}</span>
                  </div>
                  <div className="mt-1 flex justify-between border-t border-gray-200 pt-3">
                    <span className="text-[16px] font-bold text-ink">Total</span>
                    <span className="text-[16px] font-bold text-ink">{formatMoney(total, currency)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="py-6 text-center text-[14px] text-gray-400">Add items to start building this order</p>
            )}
          </div>
        ) : null}

        {step === 'products' ? (
          <OrderProductPickerBody
            products={products}
            loading={productsLoading}
            selecting={variantsLoading}
            currency={currency}
            onSelectProduct={(product) => void handleProductSelect(product)}
          />
        ) : null}

        {step === 'variants' ? (
          <OrderVariantPickerBody
            product={pendingProduct}
            variants={pendingVariants}
            loading={variantsLoading}
            currency={currency}
            onSelectVariant={(variant) => {
              if (pendingProduct) addToCart(pendingProduct, variant)
            }}
          />
        ) : null}

        {step === 'fulfillment' ? (
          <div className="flex flex-col gap-2">
            {notice ? <p className="text-center text-[13px] font-medium text-[#E11D48]">{notice}</p> : null}
            {modeButtons
              .filter((mode) => mode.show)
              .map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className="rounded-2xl border border-gray-200 px-4 py-3 text-left text-[15px] font-semibold text-ink"
                  onClick={() => {
                    setFulfillment(mode.id)
                    setNotice(null)
                    if (mode.id === 'dine_in') {
                      if (!tablesReady) {
                        setNotice('Loading tables')
                        return
                      }
                      if (tables.length === 0) {
                        void submitOrder('dine_in')
                        return
                      }
                    }
                    setGuestName(customer?.name?.trim() ?? '')
                    setGuestPhone(customer ? customerDisplayPhone(customer) ?? '' : '')
                    setStep('details')
                  }}
                >
                  {mode.label}
                </button>
              ))}
          </div>
        ) : null}

        {step === 'details' ? (
          <div className="flex flex-col gap-3">
            {fulfillment === 'dine_in' ? (
              <TablePicker tables={tables} tableId={tableId} onChange={setTableId} />
            ) : null}

            {fulfillment !== 'dine_in' ? (
              <>
                <Input
                  label={fulfillment === 'pickup' ? 'Name (optional)' : 'Name'}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
                <Input
                  label={
                    fulfillment === 'local_delivery'
                      ? 'WhatsApp number'
                      : fulfillment === 'pickup'
                        ? 'Phone number (optional)'
                        : 'Phone number'
                  }
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  inputMode="tel"
                />
              </>
            ) : null}

            {fulfillment === 'local_delivery' ? (
              <>
                <Input label="Landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} />
                <MapPinPicker
                  lat={pinLat}
                  lng={pinLng}
                  areaLat={policies?.store_lat ?? null}
                  areaLng={policies?.store_lng ?? null}
                  radiusKm={policies?.local_delivery_radius_km ?? null}
                  onChange={(lat, lng) => {
                    setPinLat(lat)
                    setPinLng(lng)
                  }}
                />
              </>
            ) : null}

            {fulfillment === 'courier' ? (
              <>
                <Input label="Address" value={courierAddress} onChange={(e) => setCourierAddress(e.target.value)} />
                <Input label="City" value={courierCity} onChange={(e) => setCourierCity(e.target.value)} />
                <Input label="District" value={courierDistrict} onChange={(e) => setCourierDistrict(e.target.value)} />
                <Input label="State" value={courierState} onChange={(e) => setCourierState(e.target.value)} />
                <Input
                  label="Postcode"
                  value={courierPostcode}
                  onChange={(e) => setCourierPostcode(e.target.value)}
                  inputMode="numeric"
                />
              </>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <OrderCustomerPickerModal
        open={customerPickerOpen}
        storeId={storeId}
        selectedCustomerId={customer?.id ?? null}
        onClose={() => setCustomerPickerOpen(false)}
        onSelectCustomer={setCustomer}
      />
    </>
  )
}
