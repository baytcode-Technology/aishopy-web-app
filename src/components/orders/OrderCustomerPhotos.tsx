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

function photoFileName(url: string, index: number): string {
  try {
    const base = decodeURIComponent(new URL(url).pathname.split('/').pop() || '')
    if (/\.(jpe?g|png)$/i.test(base)) return base
  } catch {
    /* use the fallback name */
  }
  return `customer-photo-${index + 1}.jpg`
}

async function saveOriginalPhoto(url: string, index: number): Promise<void> {
  const res = await fetch(url)
  if (!res.ok) throw new Error('Could not download photo')
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = photoFileName(url, index)
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(objectUrl)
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
  const [downloadingUrl, setDownloadingUrl] = useState<string | null>(null)
  const [downloadError, setDownloadError] = useState<string | null>(null)

  const downloadPhoto = async (url: string, index: number) => {
    setDownloadError(null)
    setDownloadingUrl(url)
    try {
      await saveOriginalPhoto(url, index)
    } catch {
      setDownloadError('Could not download this photo. Open the original and save it from there.')
    } finally {
      setDownloadingUrl(null)
    }
  }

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
          <div className="flex flex-col gap-2">
            {line.photos.map((url, index) => (
              <div key={url} className="overflow-hidden rounded-xl border border-gray-300 bg-surface">
                <div className="flex items-center justify-end gap-1.5 border-b border-gray-200 px-2 py-2">
                  <span className="mr-auto pl-1 text-[12px] font-semibold text-gray-500">
                    Photo {index + 1}
                  </span>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center rounded-full border border-gray-300 bg-surface px-3 text-[12px] font-semibold text-ink"
                  >
                    Open
                  </a>
                  <button
                    type="button"
                    disabled={downloadingUrl === url}
                    onClick={() => void downloadPhoto(url, index)}
                    aria-label={`Download photo ${index + 1}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-gray-300 bg-surface px-3 text-[12px] font-semibold text-ink disabled:opacity-60"
                  >
                    {downloadingUrl === url ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-ink" />
                    ) : (
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                        <path d="M12 3v10.2l3.6-3.6 1.4 1.4L12 17 7 11l1.4-1.4L11 13.2V3h1ZM5 19h14v2H5v-2Z" />
                      </svg>
                    )}
                    Download
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenUrl(url)}
                  className="block w-full bg-gray-50"
                  aria-label={`Preview photo ${index + 1}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-40 w-full object-contain" />
                </button>
              </div>
            ))}
          </div>
          {downloadError ? (
            <p className="mt-2 text-[12px] font-medium text-[#E11D48]">{downloadError}</p>
          ) : null}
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
