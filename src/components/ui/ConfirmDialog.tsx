'use client'

import { Button } from '@/components/ui/Button'
import { MenuIcon } from '@/components/ui/MenuIcons'
import { Modal } from '@/components/ui/Modal'
import { useEffect } from 'react'

type Props = {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: 'danger' | 'primary'
  /** Danger matches the mobile confirm card: centered, red border, warning icon. */
  tone?: 'default' | 'danger'
  loading?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  confirmVariant = 'danger',
  tone = 'default',
  loading,
  onCancel,
  onConfirm,
}: Props) {
  useEffect(() => {
    if (!open || tone !== 'danger') return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [loading, onCancel, open, tone])

  if (tone === 'danger') {
    if (!open) return null
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
        <button
          type="button"
          aria-label="Dismiss"
          className="absolute inset-0 bg-ink-overlay"
          onClick={() => {
            if (!loading) onCancel()
          }}
        />
        <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#E11D48] bg-surface p-6">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FFE4E6] text-[#E11D48]">
            <MenuIcon name="exclamation-triangle" className="h-[18px] w-[18px]" />
          </div>
          <h2 className="mb-2 text-xl font-extrabold tracking-tight text-[#E11D48]">{title}</h2>
          <p className="mb-6 text-[15px] leading-[22px] text-ink">{message}</p>
          <div className="flex gap-3">
            <div className="min-w-0 flex-1">
              <Button label={cancelLabel} variant="outline" disabled={loading} onClick={onCancel} />
            </div>
            <div className="min-w-0 flex-1">
              <Button
                label={confirmLabel}
                variant="destructive"
                loading={loading}
                onClick={onConfirm}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Modal
      open={open}
      title={title}
      onClose={() => {
        if (!loading) onCancel()
      }}
      footer={
        <div className="flex gap-3">
          <Button label={cancelLabel} variant="outline" disabled={loading} onClick={onCancel} />
          <Button
            label={confirmLabel}
            variant={confirmVariant}
            loading={loading}
            onClick={onConfirm}
          />
        </div>
      }
    >
      <p className="text-[15px] leading-6 text-gray-600">{message}</p>
    </Modal>
  )
}
