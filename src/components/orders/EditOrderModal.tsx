'use client'

import { useEffect, useMemo, useState } from 'react'
import { OrderCartLine } from '@/components/orders/order-create/OrderCartLine'
import { OrderProductPickerBody } from '@/components/orders/order-create/OrderProductPickerBody'
import { OrderVariantPickerBody } from '@/components/orders/order-create/OrderVariantPickerBody'
import { TablePicker } from '@/components/orders/order-create/TablePicker'
import {
  cartLineKey,
  type CartLine,
  unitPrice,
} from '@/components/orders/order-create/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { MapPinPicker } from '@/components/store/MapPinPicker'
import { fetchProduct, fetchProducts } from '@/core/api/products'
import { updateOrderItems } from '@/core/api/orders'
import { fetchTables, type StoreTable } from '@/core/api/tables'
import { getErrorMessage } from '@/core/lib/api-error'
import { formatMoney } from '@/core/lib/format-money'
import { isPosOrder } from '@/core/lib/order-invoice'
import { getProductStatus } from '@/core/lib/product-status'
import type { Order, OrderItem } from '@/core/types/order'
import type { Product, ProductVariant } from '@/core/types/product'

type AddressDraft = {
  name: string
  phone: string
  landmark: string
  lat: number | null
  lng: number | null
  address: string
  city: string
  district: string
  state: string
  postcode: string
}

type Props = {
  open: boolean
  order: Order
  storeId: number
  currency?: string
  dineInEnabled?: boolean
  storeLat?: number | null
  storeLng?: number | null
  radiusKm?: number | null
  onClose: () => void
  onSaved: () => void
}

type EditStep = 'cart' | 'products' | 'variants'

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asCoord(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function addressFromOrder(order: Order): AddressDraft {
  const raw =
    order.shipping_address && typeof order.shipping_address === 'object'
      ? (order.shipping_address as Record<string, unknown>)
      : {}
  return {
    name: asText(raw.name),
    phone: asText(raw.whatsapp_number) || asText(raw.phone_number),
    landmark: asText(raw.landmark),
    lat: asCoord(raw.lat),
    lng: asCoord(raw.lng),
    address: asText(raw.address),
    city: asText(raw.city),
    district: asText(raw.district),
    state: asText(raw.state),
    postcode: asText(raw.postcode),
  }
}

function snapshotProduct(item: OrderItem, storeId: number): Product {
  const snapshot = item.snapshot as {
    product?: {
      id?: number
      name?: string
      description?: string | null
      sku?: string | null
      base_price?: number
      compare_at_price?: number | null
      thumbnail_url?: string | null
      images?: string[]
    }
  }
  const product = snapshot.product
  return {
    id: item.product_id,
    store_id: storeId,
    category_id: null,
    name: product?.name ?? 'Product',
    description: product?.description ?? null,
    sku: product?.sku ?? null,
    base_price: product?.base_price ?? item.unit_price,
    compare_at_price: product?.compare_at_price ?? null,
    track_inventory: false,
    stock_qty: 0,
    images: product?.images ?? [],
    thumbnail_url: product?.thumbnail_url ?? null,
    status: 'active',
    is_active: true,
    sort_order: 0,
    metadata: {},
    created_at: '',
    updated_at: '',
  }
}

function snapshotVariant(item: OrderItem): ProductVariant | null {
  if (!item.variant_id) return null
  const snapshot = item.snapshot as {
    variant?: {
      id?: number
      name?: string
      options?: Record<string, unknown>
      price?: number | null
      price_delta?: number
      compare_at_price?: number | null
      sku?: string | null
      image_url?: string | null
    } | null
  }
  const variant = snapshot.variant
  return {
    id: item.variant_id,
    product_id: item.product_id,
    name: variant?.name ?? 'Variant',
    options: variant?.options ?? {},
    price: variant?.price ?? item.unit_price,
    price_delta: variant?.price_delta ?? 0,
    compare_at_price: variant?.compare_at_price ?? null,
    stock_qty: 0,
    sku: variant?.sku ?? null,
    image_url: variant?.image_url ?? null,
    is_active: true,
    sort_order: 0,
  }
}

export function EditOrderModal({
  open,
  order,
  storeId,
  currency,
  dineInEnabled,
  storeLat = null,
  storeLng = null,
  radiusKm = null,
  onClose,
  onSaved,
}: Props) {
  const [cart, setCart] = useState<CartLine[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [productsLoading, setProductsLoading] = useState(false)
  const [tables, setTables] = useState<StoreTable[]>([])
  const [tableId, setTableId] = useState<number | null>(order.table_id ?? null)
  const [step, setStep] = useState<EditStep>('cart')
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null)
  const [pendingVariants, setPendingVariants] = useState<ProductVariant[]>([])
  const [variantsLoading, setVariantsLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<AddressDraft>(addressFromOrder(order))

  useEffect(() => {
    if (!open) return
    setTableId(order.table_id ?? null)
    setDraft(addressFromOrder(order))
    setStep('cart')
    setPendingProduct(null)
    setPendingVariants([])
    setVariantsLoading(false)
    setError(null)
    setProductsLoading(true)

    const load = async () => {
      try {
        const res = await fetchProducts(storeId)
        const active = res.data.products.filter((product) => getProductStatus(product) === 'active')
        setProducts(active)
        const productIds = [...new Set((order.items ?? []).map((item) => item.product_id))]
        const details = await Promise.all(
          productIds.map(async (productId) => {
            try {
              return await fetchProduct(productId, storeId)
            } catch {
              return null
            }
          }),
        )
        const productById = new Map<number, Product>()
        const variantsByProduct = new Map<number, ProductVariant[]>()
        for (const product of active) productById.set(product.id, product)
        for (const detail of details) {
          if (!detail) continue
          productById.set(detail.data.product.id, detail.data.product)
          variantsByProduct.set(detail.data.product.id, detail.data.variants)
        }
        setCart(
          (order.items ?? []).map((item) => {
            const product = productById.get(item.product_id) ?? snapshotProduct(item, storeId)
            const variants = variantsByProduct.get(item.product_id) ?? []
            const variant =
              (item.variant_id
                ? variants.find((row) => row.id === item.variant_id) ?? snapshotVariant(item)
                : null) ?? null
            return {
              key: cartLineKey(item.product_id, item.variant_id),
              productId: item.product_id,
              variantId: item.variant_id,
              quantity: item.quantity,
              product,
              variant,
            }
          }),
        )
      } catch (e) {
        setError(getErrorMessage(e, 'Could not load products'))
        setCart(
          (order.items ?? []).map((item) => ({
            key: cartLineKey(item.product_id, item.variant_id),
            productId: item.product_id,
            variantId: item.variant_id,
            quantity: item.quantity,
            product: snapshotProduct(item, storeId),
            variant: snapshotVariant(item),
          })),
        )
      } finally {
        setProductsLoading(false)
      }
    }

    void load()
    if (dineInEnabled) {
      void fetchTables(storeId)
        .then((rows) => setTables(rows.filter((table) => table.is_active)))
        .catch(() => setTables([]))
    } else {
      setTables([])
    }
  }, [open, order, storeId, dineInEnabled])

  const total = useMemo(
    () => cart.reduce((sum, line) => sum + unitPrice(line.product, line.variant) * line.quantity, 0),
    [cart],
  )

  const addToCart = (product: Product, variant: ProductVariant | null) => {
    const key = cartLineKey(product.id, variant?.id ?? null)
    setCart((current) => {
      const existing = current.find((line) => line.key === key)
      if (existing) {
        return current.map((line) =>
          line.key === key ? { ...line, quantity: line.quantity + 1 } : line,
        )
      }
      return [
        ...current,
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
    setPendingProduct(null)
    setPendingVariants([])
    setStep('cart')
  }

  const handleProductSelect = async (product: Product) => {
    if (variantsLoading) return
    setPendingProduct(product)
    setVariantsLoading(true)
    setError(null)
    try {
      const res = await fetchProduct(product.id, storeId)
      const active = res.data.variants.filter((variant) => variant.is_active)
      if (active.length > 0) {
        setPendingVariants(active)
        setStep('variants')
      } else {
        addToCart(product, null)
      }
    } catch (e) {
      setError(getErrorMessage(e, 'Could not load product'))
      setPendingProduct(null)
    } finally {
      setVariantsLoading(false)
    }
  }

  const save = async () => {
    if (cart.length === 0) {
      setError('Add at least one item')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const shipping_address: Record<string, unknown> = {
        ...(draft.name.trim() ? { name: draft.name.trim() } : {}),
        ...(draft.phone.trim()
          ? { phone_number: draft.phone.trim(), whatsapp_number: draft.phone.trim() }
          : {}),
      }
      if (order.fulfillment_type === 'local_delivery') {
        shipping_address.landmark = draft.landmark.trim()
        if (draft.lat != null) shipping_address.lat = draft.lat
        if (draft.lng != null) shipping_address.lng = draft.lng
      }
      if (order.fulfillment_type === 'courier' || !order.fulfillment_type) {
        shipping_address.address = draft.address.trim()
        shipping_address.city = draft.city.trim()
        shipping_address.district = draft.district.trim()
        shipping_address.state = draft.state.trim()
        shipping_address.postcode = draft.postcode.trim()
      }
      await updateOrderItems(order.id, {
        store_id: storeId,
        items: cart.map((line) => ({
          product_id: line.productId,
          quantity: line.quantity,
          ...(line.variantId ? { variant_id: line.variantId } : {}),
        })),
        ...(order.fulfillment_type === 'dine_in'
          ? {
              table_id: tableId,
              shipping_address,
            }
          : {}),
        ...(order.fulfillment_type && order.fulfillment_type !== 'dine_in'
          ? { shipping_address }
          : {}),
      })
      onSaved()
      onClose()
    } catch (e) {
      setError(getErrorMessage(e, 'Could not update order'))
    } finally {
      setSaving(false)
    }
  }

  const handleClose = () => {
    if (step === 'variants') {
      setPendingProduct(null)
      setPendingVariants([])
      setStep('products')
      return
    }
    if (step === 'products') {
      setStep('cart')
      return
    }
    onClose()
  }

  const modalTitle =
    step === 'products'
      ? 'Products'
      : step === 'variants'
        ? (pendingProduct?.name ?? 'Choose variant')
        : 'Edit order'
  const modalSubtitle = step === 'variants' ? 'Select a variant to add' : undefined
  const contactOptional = order.fulfillment_type === 'pickup' && isPosOrder(order)

  return (
    <Modal
      open={open}
      title={modalTitle}
      subtitle={modalSubtitle}
      onClose={handleClose}
      footer={
        step === 'cart' ? (
          <div className="flex flex-col gap-2">
            {error ? <p className="text-center text-[13px] font-medium text-[#E11D48]">{error}</p> : null}
            <Button
              label={`Save · ${formatMoney(total, currency)}`}
              loading={saving}
              disabled={cart.length === 0 || productsLoading}
              onClick={() => void save()}
              className="border-ink bg-ink"
            />
          </div>
        ) : undefined
      }
    >
      {step !== 'cart' && error ? (
        <p className="mb-3 text-[13px] font-medium text-[#E11D48]">{error}</p>
      ) : null}

      {step === 'cart' ? (
        <div className="flex flex-col gap-3">
          {order.fulfillment_type === 'dine_in' && tables.length > 0 ? (
            <TablePicker tables={tables} tableId={tableId} onChange={setTableId} />
          ) : null}
          {order.fulfillment_type === 'pickup' ||
          order.fulfillment_type === 'local_delivery' ||
          order.fulfillment_type === 'courier' ? (
            <>
              <Input
                label={contactOptional ? 'Name (optional)' : 'Name'}
                value={draft.name}
                onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))}
              />
              <Input
                label={
                  order.fulfillment_type === 'local_delivery'
                    ? 'WhatsApp number'
                    : contactOptional
                      ? 'Phone number (optional)'
                      : 'Phone number'
                }
                value={draft.phone}
                onChange={(e) => setDraft((current) => ({ ...current, phone: e.target.value }))}
                inputMode="tel"
              />
            </>
          ) : null}
          {order.fulfillment_type === 'local_delivery' ? (
            <>
              <Input
                label="Landmark"
                value={draft.landmark}
                onChange={(e) => setDraft((current) => ({ ...current, landmark: e.target.value }))}
              />
              <MapPinPicker
                lat={draft.lat}
                lng={draft.lng}
                areaLat={storeLat}
                areaLng={storeLng}
                radiusKm={radiusKm}
                onChange={(lat, lng) => setDraft((current) => ({ ...current, lat, lng }))}
              />
            </>
          ) : null}
          {order.fulfillment_type === 'courier' ? (
            <>
              <Input
                label="Address"
                value={draft.address}
                onChange={(e) => setDraft((current) => ({ ...current, address: e.target.value }))}
              />
              <Input
                label="City"
                value={draft.city}
                onChange={(e) => setDraft((current) => ({ ...current, city: e.target.value }))}
              />
              <Input
                label="District"
                value={draft.district}
                onChange={(e) => setDraft((current) => ({ ...current, district: e.target.value }))}
              />
              <Input
                label="State"
                value={draft.state}
                onChange={(e) => setDraft((current) => ({ ...current, state: e.target.value }))}
              />
              <Input
                label="Postcode"
                value={draft.postcode}
                onChange={(e) => setDraft((current) => ({ ...current, postcode: e.target.value }))}
                inputMode="numeric"
              />
            </>
          ) : null}

          <button
            type="button"
            className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-surface py-3.5"
            onClick={() => setStep('products')}
          >
            <span className="text-lg text-ink">+</span>
            <span className="text-[15px] font-semibold text-ink">Add item</span>
          </button>

          {productsLoading ? (
            <div className="flex items-center justify-center py-10">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-gray-200 border-t-brand-primary" />
            </div>
          ) : cart.length > 0 ? (
            <div>
              {cart.map((line) => (
                <OrderCartLine
                  key={line.key}
                  line={line}
                  currency={currency}
                  onQuantityChange={(quantity) =>
                    setCart((current) =>
                      current.map((row) =>
                        row.key === line.key ? { ...row, quantity: Math.max(1, quantity) } : row,
                      ),
                    )
                  }
                  onRemove={() => setCart((current) => current.filter((row) => row.key !== line.key))}
                />
              ))}
              <div className="mt-1 flex flex-col gap-2 border-t border-gray-200 pt-4">
                <div className="flex justify-between">
                  <span className="text-[14px] text-gray-500">Items total</span>
                  <span className="text-[14px] text-ink">{formatMoney(total, currency)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-gray-200 pt-3">
                  <span className="text-[16px] font-bold text-ink">Total</span>
                  <span className="text-[16px] font-bold text-ink">{formatMoney(total, currency)}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="py-6 text-center text-[14px] text-gray-400">Add items to keep this order</p>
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
    </Modal>
  )
}
