import { authenticatedFetch } from '@/core/api/client'
import { endpoints } from '@/core/api/endpoints'

export type InboxAiSettings = {
  ai_auto_reply_enabled: boolean
  preset_replies_enabled: boolean
  ai_system_prompt: string | null
  ai_language: string | null
  ai_order_confirm_reply: string | null
  /** Null or missing until the server supports the welcome message. */
  welcome_message_enabled?: boolean | null
  welcome_message?: string | null
  ai_third_party_consented: boolean
  premium: boolean
  ai_access: boolean
  marketing_access: boolean
}

export type StoreReplyRule = {
  id: number
  store_id: number
  match_text: string
  reply_text: string
  enabled: boolean
  sort_order: number
}

export type InboxAiSettingsResponse = {
  success: boolean
  message: string
  data: InboxAiSettings
}

export async function fetchInboxAiSettings(storeId: number): Promise<InboxAiSettingsResponse> {
  return authenticatedFetch<InboxAiSettingsResponse>(endpoints.inboxAiSettings(storeId))
}

export async function updateInboxAiSettings(
  storeId: number,
  payload: Partial<{
    ai_auto_reply_enabled: boolean
    preset_replies_enabled: boolean
    ai_system_prompt: string | null
    ai_language: string | null
    ai_order_confirm_reply: string | null
    welcome_message_enabled: boolean
    welcome_message: string | null
    ai_third_party_consent: true
  }>,
): Promise<InboxAiSettingsResponse> {
  return authenticatedFetch<InboxAiSettingsResponse>(endpoints.inboxAiSettings(storeId), {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function fetchReplyRules(storeId: number): Promise<StoreReplyRule[]> {
  const res = await authenticatedFetch<{ success: boolean; data: { rules: StoreReplyRule[] } }>(
    `${endpoints.inboxAiSettings(storeId).replace('/settings', '/reply-rules')}`,
  )
  return res.data.rules
}

export async function createReplyRule(
  storeId: number,
  payload: { match_text: string; reply_text: string },
): Promise<StoreReplyRule> {
  const res = await authenticatedFetch<{ success: boolean; data: { rule: StoreReplyRule } }>(
    endpoints.inboxAiSettings(storeId).replace('/settings', '/reply-rules'),
    { method: 'POST', body: JSON.stringify(payload) },
  )
  return res.data.rule
}

export async function deleteReplyRule(storeId: number, ruleId: number): Promise<void> {
  await authenticatedFetch(
    `${endpoints.inboxAiSettings(storeId).replace('/settings', `/reply-rules/${ruleId}`)}`,
    { method: 'DELETE' },
  )
}

export async function setChatReplyMode(input: {
  channel: 'whatsapp' | 'instagram'
  storeId: number
  conversationId: number
  replyMode: 'ai' | 'manual'
}): Promise<void> {
  const base =
    input.channel === 'whatsapp'
      ? endpoints.whatsappReplyMode(input.conversationId, input.storeId)
      : endpoints.instagramReplyMode(input.conversationId, input.storeId)

  await authenticatedFetch(base, {
    method: 'POST',
    body: JSON.stringify({ reply_mode: input.replyMode }),
  })
}
