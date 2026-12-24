const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL?.trim() ?? ''
const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() ?? 'http://localhost:3001'
const storefrontBaseDomain =
  process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN?.trim() || 'aishopy.io'
const storefrontPreviewBaseUrl =
  process.env.NEXT_PUBLIC_STOREFRONT_PREVIEW_BASE_URL?.trim() || `https://${storefrontBaseDomain}`
const googleWebClientId = process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? ''
const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? ''
const paddleClientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN?.trim() ?? ''
const paddleEnvironment =
  process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === 'live' ? 'live' : 'sandbox'

export const env = {
  apiBaseUrl,
  appUrl,
  storefrontBaseDomain,
  storefrontPreviewBaseUrl,
  googleWebClientId,
  vapidPublicKey,
  paddleClientToken,
  paddleEnvironment,
} as const

export function getGoogleRedirectUri(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/google-callback`
  }
  return `${env.appUrl.replace(/\/$/, '')}/google-callback`
}
