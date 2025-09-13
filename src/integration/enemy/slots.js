// src/integration/enemy/slots.js
// 单一职责：槽位数组的生成与占用/释放

/** 生成槽位数组 */
export function createSlots(heroViewY, Y_RANGE, slotGapY) {
  const slots = []
  for (let y = heroViewY - Y_RANGE; y <= heroViewY + Y_RANGE; y += slotGapY) {
    slots.push({ y, occ: null })
  }
  return slots
}

/**
 * 从 slots 中占用距离 fromY 最近的空槽
 * @returns {number|null}
 */
export function claimNearestFreeSlot(slots, fromY) {
  if (!slots || slots.length === 0) return null
  let bestI = -1
  let bestD = 1e9
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].occ) continue
    const d = Math.abs(slots[i].y - fromY)
    if (d < bestD) { bestD = d; bestI = i }
  }
  if (bestI >= 0) {
    slots[bestI].occ = /** @type {any} */ (true)
    return bestI
  }
  return null
}

export function releaseSlot(slots, i) {
  if (i == null || i < 0 || i >= slots.length) return
  slots[i].occ = null
}

