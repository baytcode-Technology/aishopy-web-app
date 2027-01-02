/** Blank means no limit. Undefined means the text is not a valid amount. */
export function parseChatCodLimit(text: string): number | null | undefined {
  const value = text.replace(/[,\s]/g, '')
  if (!value) return null
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return undefined
  const amount = Number(value)
  return amount > 0 && amount <= 10_000_000 ? amount : undefined
}
