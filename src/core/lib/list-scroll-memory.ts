export type ListMemory<TUi = unknown, TData = unknown> = {
  offset: number
  restore: boolean
  ui?: TUi
}

type StoredMemory = {
  offset: number
  restore: boolean
  ui?: unknown
}

const PREFIX = 'aishopy.listScroll.v1'
const dataCache = new Map<string, unknown>()
const pendingRestore = new Map<string, ListMemory>()

function cacheKey(storeId: number, listKey: string): string {
  return `${storeId}:${listKey}`
}

export function listScrollStorageKey(storeId: number, listKey: string): string {
  return `${PREFIX}.${storeId}.${listKey}`
}

export function readListMemory<TUi = unknown>(
  storeId: number,
  listKey: string,
): ListMemory<TUi> | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(listScrollStorageKey(storeId, listKey))
    if (!raw) return null
    const parsed = JSON.parse(raw) as StoredMemory
    if (typeof parsed.offset !== 'number' || !Number.isFinite(parsed.offset)) return null
    return {
      offset: Math.max(0, parsed.offset),
      restore: parsed.restore === true,
      ui: parsed.ui as TUi | undefined,
    }
  } catch {
    return null
  }
}

export function writeListMemory<TUi = unknown>(
  storeId: number,
  listKey: string,
  patch: Partial<ListMemory<TUi>>,
): void {
  if (typeof window === 'undefined') return
  try {
    const current = readListMemory<TUi>(storeId, listKey)
    const next: StoredMemory = {
      offset: patch.offset ?? current?.offset ?? 0,
      restore: patch.restore ?? current?.restore ?? false,
      ui: patch.ui !== undefined ? patch.ui : current?.ui,
    }
    sessionStorage.setItem(listScrollStorageKey(storeId, listKey), JSON.stringify(next))
  } catch {
    // Private mode / quota — in-memory cache still helps this session.
  }
}

export function markListRestore(storeId: number, listKey: string, offset?: number): void {
  writeListMemory(storeId, listKey, {
    restore: true,
    ...(typeof offset === 'number' ? { offset } : {}),
  })
}

export function consumeListRestore(storeId: number, listKey: string): ListMemory | null {
  const key = cacheKey(storeId, listKey)
  const pending = pendingRestore.get(key)
  if (pending) return pending
  const current = readListMemory(storeId, listKey)
  if (!current?.restore) return null
  writeListMemory(storeId, listKey, { restore: false })
  pendingRestore.set(key, current)
  return current
}

export function finishListRestore(storeId: number, listKey: string): void {
  pendingRestore.delete(cacheKey(storeId, listKey))
}

export function clearListRestore(storeId: number, listKey: string): void {
  writeListMemory(storeId, listKey, { restore: false })
}

export function listKeyFromTabHref(href: string): string | null {
  if (href === '/orders' || href.startsWith('/orders/')) return 'orders'
  if (href === '/inbox' || href.startsWith('/inbox/')) return 'inbox'
  if (href === '/products' || href.startsWith('/products/')) return 'products'
  return null
}

export function getListCache<T>(storeId: number, listKey: string): T | undefined {
  return dataCache.get(cacheKey(storeId, listKey)) as T | undefined
}

export function setListCache<T>(storeId: number, listKey: string, data: T): void {
  dataCache.set(cacheKey(storeId, listKey), data)
}

export function getScrollParent(from?: Element | null): HTMLElement | Window {
  let node: Element | null = from ?? document.body
  let fallback: HTMLElement | null = null
  while (node && node !== document.documentElement) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node)
      const overflowY = style.overflowY
      if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') {
        if (node.scrollHeight > node.clientHeight + 1) return node
        fallback ??= node
      }
    }
    node = node.parentElement
  }
  return fallback ?? window
}

export function getScrollOffset(parent: HTMLElement | Window): number {
  if (parent === window) return window.scrollY || document.documentElement.scrollTop || 0
  return (parent as HTMLElement).scrollTop
}

export function setScrollOffset(parent: HTMLElement | Window, offset: number): void {
  if (parent === window) {
    window.scrollTo(0, offset)
    return
  }
  ;(parent as HTMLElement).scrollTop = offset
}
