'use client'

import { CatalogHeader } from '@/components/catalog/CatalogHeader'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { authenticatedFetch } from '@/core/api/client'
import { fetchCustomers } from '@/core/api/customers'
import { getErrorMessage } from '@/core/lib/api-error'
import { hasMarketingAccess } from '@/core/lib/subscription'
import { useStore } from '@/providers/store-provider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function WhatsAppMarketingPage() {
  const router = useRouter()
  const { store } = useStore()
  const allowed = hasMarketingAccess(store)
  const [templateName, setTemplateName] = useState('')
  const [languageCode, setLanguageCode] = useState('en_US')
  const [customerCount, setCustomerCount] = useState(0)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!store?.id || !allowed) return
    void fetchCustomers(store.id)
      .then((res) => setCustomerCount(res.data.customers.filter((c) => c.whatsapp_number).length))
      .catch(() => setCustomerCount(0))
  }, [allowed, store?.id])

  const send = async () => {
    if (!store?.id) return
    setSending(true)
    setError(null)
    setNotice(null)
    try {
      const res = await authenticatedFetch<{
        success: boolean
        data: { sent: number; failed: number; attempted: number }
      }>('/api/whatsapp/marketing/send', {
        method: 'POST',
        body: JSON.stringify({
          store_id: store.id,
          templateName: templateName.trim(),
          languageCode: languageCode.trim() || 'en_US',
        }),
      })
      setNotice(`Sent ${res.data.sent} of ${res.data.attempted}. Failed: ${res.data.failed}.`)
    } catch (e) {
      setError(getErrorMessage(e, 'Could not send marketing templates'))
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="min-h-full bg-gray-100">
      <CatalogHeader
        title="WhatsApp marketing"
        subtitle="Send an approved Meta template to customers"
        onBack={() => router.back()}
      />
      <div className="flex flex-col gap-4 px-5 pb-10 pt-4">
        {!allowed ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold text-amber-900">Gold plan required</p>
            <p className="mt-1 text-sm text-amber-800">
              WhatsApp marketing is available on Gold. Templates must already be approved in Meta.
            </p>
            <div className="mt-3">
              <Button label="View plans" variant="outline" onClick={() => router.push('/subscription')} />
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-gray-500">
              Sends to up to 50 customers who have a WhatsApp number. Use only approved template names.
            </p>
            <p className="text-sm font-semibold text-ink">{customerCount} customers with WhatsApp</p>
            <Input
              label="Template name"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="hello_world"
            />
            <Input
              label="Language code"
              value={languageCode}
              onChange={(e) => setLanguageCode(e.target.value)}
              placeholder="en_US"
            />
            {error ? <p className="text-sm text-[#E11D48]">{error}</p> : null}
            {notice ? <p className="text-sm font-semibold text-brand-green">{notice}</p> : null}
            <Button
              label="Send template"
              loading={sending}
              onClick={() => void send()}
              disabled={!templateName.trim()}
            />
          </>
        )}
      </div>
    </main>
  )
}
