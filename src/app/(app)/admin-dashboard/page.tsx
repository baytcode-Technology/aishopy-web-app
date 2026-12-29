'use client'

import { DeleteAccountSection } from '@/components/account/DeleteAccountSection'
import { CustomDomainPanel } from '@/components/admin/CustomDomainPanel'
import { CatalogHeader } from '@/components/catalog/CatalogHeader'
import { LockedMenuRow } from '@/components/ui/LockedMenuRow'
import { hasMarketingAccess, hasPremiumAccess } from '@/core/lib/subscription'
import { storefrontAddress } from '@/core/lib/storefront'
import { useStore } from '@/providers/store-provider'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function AdminDashboardPage() {
  const router = useRouter()
  const { store, role } = useStore()
  const premium = hasPremiumAccess(store)
  const marketing = hasMarketingAccess(store)
  const [domainOpen, setDomainOpen] = useState(false)

  useEffect(() => {
    if (role === 'staff') router.replace('/settings')
  }, [role, router])

  if (role === 'staff') return null

  const currentDomain = storefrontAddress(store)?.host ?? '—'

  const goToSubscription = () => router.push('/subscription')

  const handleDomainPress = () => {
    if (!premium) {
      goToSubscription()
      return
    }
    setDomainOpen((open) => !open)
  }

  return (
    <main className="min-h-full bg-gray-100">
      <CatalogHeader
        title="Admin Dashboard"
        subtitle="Connect channels and manage integrations"
        onBack={() => router.back()}
      />
      <div className="flex flex-col gap-4 px-5 pb-10 pt-2">
        <p className="mb-1 text-[14px] leading-5 text-gray-500">
          Link your business accounts through Meta. Manage your store domain below.
        </p>

        <LockedMenuRow
          locked={!premium}
          onLockedPress={goToSubscription}
          label="WhatsApp"
          value="Connect phone + inbox"
          icon="whatsapp"
          showChevron
          onPress={() => router.push('/connect-whatsapp')}
        />

        <LockedMenuRow
          locked={!premium}
          onLockedPress={goToSubscription}
          label="Instagram"
          value="Connect business account"
          icon="instagram"
          showChevron
          onPress={() => router.push('/instagram-connect')}
        />

        <LockedMenuRow
          locked={!premium}
          onLockedPress={goToSubscription}
          label="Chat Boat"
          value="Preset replies, or AI on Gold"
          icon="magic"
          showChevron
          onPress={() => router.push('/chat-boat')}
        />

        <LockedMenuRow
          locked={!marketing}
          onLockedPress={goToSubscription}
          label="WhatsApp marketing"
          value="Send approved templates"
          icon="whatsapp"
          showChevron
          onPress={() => router.push('/whatsapp-marketing')}
        />

        <LockedMenuRow
          locked={!premium}
          onLockedPress={goToSubscription}
          label="Staff management"
          value="Invite team & assign roles"
          icon="users"
          showChevron
          onPress={() => router.push('/staff-management')}
        />

        <div>
          <LockedMenuRow
            locked={!premium}
            onLockedPress={goToSubscription}
            label="Domain"
            value={domainOpen ? 'Hide domain settings' : 'Current & custom domain'}
            icon="globe"
            showChevron={premium}
            onPress={handleDomainPress}
          />

          {domainOpen && premium ? (
            <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-surface">
              <div className="border-b border-gray-100 px-5 py-4">
                <p className="mb-1.5 text-[10px] uppercase tracking-widest text-gray-400">
                  Current domain
                </p>
                <p className="text-[15px] font-semibold text-ink">{currentDomain}</p>
                <p className="mt-1.5 text-[13px] text-gray-500">Your live storefront address</p>
              </div>
              <CustomDomainPanel />
            </div>
          ) : null}
        </div>

        <DeleteAccountSection storeName={store?.name} />
      </div>
    </main>
  )
}
