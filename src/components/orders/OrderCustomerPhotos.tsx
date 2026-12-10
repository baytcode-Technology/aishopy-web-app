'use client'

import { DetailSection } from '@/components/catalog/DetailSection'
import { ImagePreviewModal } from '@/components/catalog/ImagePreviewModal'
import type { OrderItem } from '@/core/types/order'
import { useState } from 'react'

type FramePhotos = {
  key: string
  title: string
  photos: string[]
  note: string | null
}

function framePhotosFromItem(item: OrderItem): FramePhotos | null {
  const snapshot = item.snapshot ?? {}
  const rawPhotos = snapshot.customer_photos
  const photos = Array.isArray(rawPhotos)
    ? rawPhotos.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    : []
  const rawNote = snapshot.customer_note
  const note = typeof rawNote === 'string' && rawNote.trim() ? rawNote.trim() : null
  if (photos.length === 0 && !note) return null

  const product = snapshot.product as { name?: string } | null
  const variant = snapshot.variant as { name?: string } | null
  const title = [product?.name, variant?.name].filter(Boolean).join(' — ') || 'Customer photos'
  return { key: String(item.id), title, photos, note }
}

export function OrderCustomerPhotos({ items }: { items: OrderItem[] }) {
  const lines = items
    .map(framePhotosFromItem)
    .filter((line): line is FramePhotos => line != null)
  const [openUrl, setOpenUrl] = useState<string | null>(null)

  if (lines.length === 0) return null

  return (
    <>
      {lines.map((line) => (
        <DetailSection key={line.key} className="p-3.5">
          <div className="mb-2.5">
            <p className="text-[13px] font-bold text-ink">Photos for this frame</p>
            <p className="text-[12px] text-gray-500">{line.title}</p>
          </div>
          {line.note ? <p className="mb-2.5 text-[13px] leading-5 text-ink">{line.note}</p> : null}
          <div className="flex flex-wrap gap-2">
            {line.photos.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setOpenUrl(url)}
                className="h-24 w-24 overflow-hidden rounded-xl border border-gray-200 bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="h-full w-full object-contain" />
              </button>
            ))}
          </div>
          <div className="mt-2.5 flex flex-col gap-1">
            {line.photos.map((url, index) => (
              <a
                key={`${url}-open`}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-[13px] font-semibold text-brand-primary"
              >
                Open original photo {index + 1}
              </a>
            ))}
          </div>
        </DetailSection>
      ))}
      <ImagePreviewModal
        open={openUrl != null}
        imageUri={openUrl}
        title="Customer photo"
        onClose={() => setOpenUrl(null)}
      />
    </>
  )
}
