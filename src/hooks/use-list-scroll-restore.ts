'use client'

import {
  consumeListRestore,
  finishListRestore,
  getScrollOffset,
  getScrollParent,
  markListRestore,
  readListMemory,
  setScrollOffset,
  writeListMemory,
} from '@/core/lib/list-scroll-memory'
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'

type Options<TUi> = {
  storeId: number | undefined
  listKey: string
  ready: boolean
  ui: TUi
  rootRef: RefObject<HTMLElement | null>
  onRestoreUi?: (ui: TUi) => void
}

export function useListScrollRestore<TUi>({
  storeId,
  listKey,
  ready,
  ui,
  rootRef,
  onRestoreUi,
}: Options<TUi>) {
  const uiRef = useRef(ui)
  uiRef.current = ui
  const onRestoreUiRef = useRef(onRestoreUi)
  onRestoreUiRef.current = onRestoreUi
  const offsetRef = useRef(0)
  const restoredUiRef = useRef(false)
  const [uiReady, setUiReady] = useState(false)

  useLayoutEffect(() => {
    if (!storeId || restoredUiRef.current) return
    restoredUiRef.current = true
    const memory = readListMemory<TUi>(storeId, listKey)
    if (memory?.restore && memory.ui !== undefined) {
      onRestoreUiRef.current?.(memory.ui)
    }
    setUiReady(true)
  }, [storeId, listKey])

  useLayoutEffect(() => {
    if (!storeId) return
    writeListMemory(storeId, listKey, { ui })
  }, [storeId, listKey, ui])

  useLayoutEffect(() => {
    if (!storeId) return
    const saved = readListMemory(storeId, listKey)
    if (saved) offsetRef.current = saved.offset
    let leaving = false
    let leaveTimer = 0

    const persist = (offset: number) => {
      offsetRef.current = offset
      writeListMemory(storeId, listKey, {
        offset,
        ui: uiRef.current,
      })
    }

    const saveOffset = () => {
      if (leaving) return
      persist(getScrollOffset(getScrollParent(rootRef.current)))
    }

    const onPointerDown = (event: PointerEvent) => {
      const currentRoot = rootRef.current
      if (!currentRoot || !(event.target instanceof Node) || !currentRoot.contains(event.target)) {
        return
      }
      persist(getScrollOffset(getScrollParent(currentRoot)))
      leaving = true
      window.clearTimeout(leaveTimer)
      leaveTimer = window.setTimeout(() => {
        leaving = false
      }, 400)
    }

    document.addEventListener('scroll', saveOffset, { capture: true, passive: true })
    window.addEventListener('scroll', saveOffset, { passive: true })
    document.addEventListener('pointerdown', onPointerDown)

    return () => {
      window.clearTimeout(leaveTimer)
      writeListMemory(storeId, listKey, {
        offset: offsetRef.current,
        ui: uiRef.current,
      })
      markListRestore(storeId, listKey, offsetRef.current)
      document.removeEventListener('scroll', saveOffset, true)
      window.removeEventListener('scroll', saveOffset)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [storeId, listKey, rootRef])

  useLayoutEffect(() => {
    if (!storeId || !ready || !uiReady) return
    const memory = consumeListRestore(storeId, listKey)
    if (!memory) return

    const apply = () => {
      const parent = getScrollParent(rootRef.current)
      setScrollOffset(parent, memory.offset)
      const current = getScrollOffset(parent)
      const restored = Math.abs(current - memory.offset) < 2
      if (restored) finishListRestore(storeId, listKey)
      return restored
    }

    apply()
    const frame = requestAnimationFrame(() => {
      apply()
      requestAnimationFrame(apply)
    })
    const timers = [40, 80, 160, 280, 450, 700, 1000, 1400].map((ms) =>
      window.setTimeout(apply, ms),
    )
    const done = window.setTimeout(() => finishListRestore(storeId, listKey), 1500)
    return () => {
      cancelAnimationFrame(frame)
      timers.forEach((timer) => window.clearTimeout(timer))
      window.clearTimeout(done)
    }
  }, [storeId, listKey, ready, uiReady, rootRef])
}
