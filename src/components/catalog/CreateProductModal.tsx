'use client'

import { CategoryPicker } from '@/components/catalog/CategoryPicker'
import {
  CustomerPhotoCountEditor,
  resolveCustomerPhotoCount,
} from '@/components/catalog/CustomerPhotoCountEditor'
import {
  ProductImagePicker,
  revokePickedImages,
  type PickedProductImage,
} from '@/components/catalog/ProductImagePicker'
import { ProductStatusPicker } from '@/components/catalog/ProductStatusPicker'
import { ShopifyVariantEditor } from '@/components/catalog/ShopifyVariantEditor'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Switch } from '@/components/ui/Switch'
import { createProduct } from '@/core/api/products'
import { getErrorMessage } from '@/core/lib/api-error'
import { parseOptionalPrice } from '@/core/lib/parse-optional-price'
import { toCreateVariantPayload, type GeneratedVariant, type VariantOption } from '@/core/lib/variant-options'
import type { Category } from '@/core/types/category'
import type { ProductStatus } from '@/core/types/product'
import { uploadProductImages } from '@/platform/upload-images'
import { useEffect, useState, type FormEvent } from 'react'

type Props = {
  open: boolean
  storeId: number
  categories: Category[]
  initialCategoryId?: number
  onClose: () => void
  onCreated: () => void
}

export function CreateProductModal({
  open,
  storeId,
  categories,
  initialCategoryId,
  onClose,
  onCreated,
}: Props) {
  const [name, setName] = useState('')
  const [basePrice, setBasePrice] = useState('')
  const [compareAtPrice, setCompareAtPrice] = useState('')
  const [stockQty, setStockQty] = useState('0')
  const [trackInventory, setTrackInventory] = useState(false)
  const [sku, setSku] = useState('')
  const [categoryId, setCategoryId] = useState<number | null>(initialCategoryId ?? null)
  const [status, setStatus] = useState<ProductStatus>('active')
  const [description, setDescription] = useState('')
  const [images, setImages] = useState<PickedProductImage[]>([])
  const [thumbnailId, setThumbnailId] = useState<string | null>(null)
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([])
  const [variants, setVariants] = useState<GeneratedVariant[]>([])
  const [imageError, setImageError] = useState('')
  const [requirePhotos, setRequirePhotos] = useState(false)
  const [photoCount, setPhotoCount] = useState('1')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setCategoryId(initialCategoryId ?? null)
  }, [open, initialCategoryId])

  const reset = () => {
    setName('')
    setBasePrice('')
    setCompareAtPrice('')
    setStockQty('0')
    setTrackInventory(false)
    setSku('')
    setCategoryId(initialCategoryId ?? null)
    setStatus('active')
    setDescription('')
    revokePickedImages(images)
    setImages([])
    setThumbnailId(null)
    setVariantOptions([])
    setVariants([])
    setImageError('')
    setRequirePhotos(false)
    setPhotoCount('1')
    setError('')
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const onSubmit = async (event?: FormEvent) => {
    event?.preventDefault()
    const trimmedName = name.trim()
    const price = Number(basePrice)
    const stock = Number(stockQty)
    const compareAt = parseOptionalPrice(compareAtPrice)
    const hasVariants = variants.length > 0

    if (!trimmedName) {
      setError('Name is required')
      return
    }
    if (!Number.isFinite(price) || price < 0) {
      setError(basePrice.trim() ? 'Enter a valid price' : 'Price is required')
      return
    }
    if (compareAt === undefined) {
      setError('Compare-at price must be a valid number')
      return
    }
    if (trackInventory && !hasVariants && (!Number.isFinite(stock) || stock < 0)) {
      setError('Stock must be a valid number')
      return
    }
    const customerPhotoCount = resolveCustomerPhotoCount(requirePhotos, photoCount)
    if (customerPhotoCount < 0) {
      setError('Photos per item must be a whole number from 1 to 6')
      return
    }
    if (images.length === 0) {
      setImageError('At least one product image is required')
      return
    }
    if (!thumbnailId) {
      setImageError('Select a thumbnail image')
      return
    }
    for (const variant of variants) {
      if (parseOptionalPrice(variant.compareAtPrice) === undefined) {
        setError(`Invalid compare at price for ${variant.name}`)
        return
      }
    }

    setError('')
    setImageError('')
    setLoading(true)
    try {
      const urls = await uploadProductImages(
        storeId,
        images.map((image) => image.file),
      )
      const thumbIndex = images.findIndex((image) => image.id === thumbnailId)
      const thumbnailUrl = urls[thumbIndex] ?? urls[0]
      if (!thumbnailUrl) throw new Error('Image upload failed')
      await createProduct({
        store_id: storeId,
        name: trimmedName,
        base_price: price,
        compare_at_price: compareAt,
        images: urls,
        thumbnail_url: thumbnailUrl,
        description: description.trim() || undefined,
        sku: sku.trim() || undefined,
        stock_qty: hasVariants || !trackInventory ? 0 : stock,
        track_inventory: trackInventory,
        mark_as_non_inventory: hasVariants ? false : !trackInventory,
        status,
        customer_photo_count: customerPhotoCount,
        is_active: status === 'active',
        category_id: categoryId ?? undefined,
        variants: variants.map((variant, index) => ({
          ...toCreateVariantPayload(variant),
          sort_order: index,
        })),
      })
      reset()
      onCreated()
    } catch (e) {
      setError(getErrorMessage(e, 'Could not create product'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      title="New product"
      onClose={handleClose}
      footer={<Button label="Create product" loading={loading} onClick={() => void onSubmit()} />}
    >
      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <ProductImagePicker
          images={images}
          thumbnailId={thumbnailId}
          onChange={(nextImages, nextThumb) => {
            setImages(nextImages)
            setThumbnailId(nextThumb)
            if (nextImages.length > 0 && nextThumb) setImageError('')
          }}
          error={imageError}
        />
        <CategoryPicker categories={categories} selectedId={categoryId} onSelect={setCategoryId} />
        <ProductStatusPicker value={status} onChange={setStatus} />
        <Input label="Product name *" value={name} onChange={(e) => setName(e.target.value)} />
        <Input
          label="Base price *"
          value={basePrice}
          onChange={(e) => setBasePrice(e.target.value)}
          inputMode="decimal"
        />
        <Input
          label="Compare at price"
          value={compareAtPrice}
          onChange={(e) => setCompareAtPrice(e.target.value)}
          inputMode="decimal"
        />
        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5">
          <span className="pr-3">
            <span className="block text-[13px] font-semibold text-ink">Track inventory</span>
            <span className="mt-0.5 block text-[11px] leading-4 text-gray-500">
              Off by default. Unlimited orders until you turn this on.
            </span>
          </span>
          <Switch
            value={trackInventory}
            onValueChange={setTrackInventory}
            aria-label="Track inventory"
            onTrack="primary"
          />
        </div>
        {trackInventory && variants.length === 0 ? (
          <Input
            label="Stock quantity"
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
            inputMode="numeric"
          />
        ) : null}
        <Input label="SKU" value={sku} onChange={(e) => setSku(e.target.value)} />
        <ShopifyVariantEditor
          options={variantOptions}
          variants={variants}
          showVariantImages={false}
          showStock={trackInventory}
          basePrice={basePrice}
          onChange={(options, nextVariants) => {
            setVariantOptions(options)
            setVariants(nextVariants)
          }}
        />
        <CustomerPhotoCountEditor
          enabled={requirePhotos}
          count={photoCount}
          onEnabledChange={(value) => {
            setRequirePhotos(value)
            if (value && !photoCount.trim()) setPhotoCount('1')
          }}
          onCountChange={setPhotoCount}
          disabled={loading}
        />
        <Input
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          multiline
        />
        {error ? <p className="text-sm text-[#E11D48]">{error}</p> : null}
      </form>
    </Modal>
  )
}
