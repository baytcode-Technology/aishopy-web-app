'use client'

import { EmptyThumb } from '@/components/catalog/EmptyThumb'
import { ProductStatusBadge } from '@/components/catalog/ProductStatusBadge'
import { Switch } from '@/components/ui/Switch'
import { setProductSoldOut } from '@/core/api/products'
import { getErrorMessage } from '@/core/lib/api-error'
import {
  getProductListStockLabel,
  isProductFullySoldOut,
  stockLabelToneClass,
  variantStockSummary,
} from '@/core/lib/product-inventory'
import type { Product } from '@/core/types/product'
import Link from 'next/link'
import { useState } from 'react'

function variantCount(product: Product): number | null {
  const summary = variantStockSummary(product)
  if (summary) return summary.count
  const n = (product.metadata as { variant_count?: number } | undefined)?.variant_count
  return typeof n === 'number' && n > 0 ? n : null
}

type Props = {
  product: Product
  onUpdated?: (product: Product) => void
}

export function ProductListRow({ product, onUpdated }: Props) {
  const variants = variantCount(product)
  const stockLabel = getProductListStockLabel(product)
  const inventoryTone = stockLabel ? stockLabelToneClass(stockLabel.tone) : 'text-gray-500'
  const soldOut = isProductFullySoldOut(product)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const setSoldOut = async (nextSoldOut: boolean) => {
    if (nextSoldOut === soldOut) return
    setSaving(true)
    setError('')
    try {
      const res = await setProductSoldOut(product.id, nextSoldOut)
      onUpdated?.(res.data)
    } catch (e) {
      setError(getErrorMessage(e, 'Could not update sold out'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex items-center gap-3 border-b border-gray-200 py-3.5">
      <Link href={`/products/${product.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
          {product.thumbnail_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.thumbnail_url} alt="" className="h-12 w-12 object-contain" />
          ) : (
            <EmptyThumb />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{product.name}</p>
          {stockLabel ? (
            <p className={`mt-0.5 text-[13px] ${inventoryTone}`}>
              {stockLabel.text}
              {variants != null ? <span className="text-gray-500">{` · ${variants} variants`}</span> : null}
            </p>
          ) : variants != null ? (
            <p className="mt-0.5 text-[13px] text-gray-500">{`${variants} variants`}</p>
          ) : null}
          {error ? <p className="mt-0.5 text-[11px] text-[#E11D48]">{error}</p> : null}
        </div>
        <ProductStatusBadge product={product} />
      </Link>
      <div className="flex w-[72px] shrink-0 flex-col items-center gap-1">
        <span className={`text-[10px] font-bold ${soldOut ? 'text-[#991B1B]' : 'text-gray-500'}`}>
          Sold out
        </span>
        <Switch
          value={soldOut}
          disabled={saving}
          onValueChange={(next) => void setSoldOut(next)}
          aria-label={`Sold out ${product.name}`}
        />
      </div>
    </div>
  )
}
