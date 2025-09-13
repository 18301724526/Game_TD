// src/integration/spine-bridge.js
// 只读桥接：对外提供骨骼世界坐标与坐标换算，不暴露渲染对象。
// 内部通过 integration.stage 与已注册的 skeleton 引用读取数据。
// 自检：若指定骨骼不存在，则回退到 AABB 中心点。

import { getSkeletonSize } from '../render/spine/utils.js'

/** @type {ReturnType<import('./spine-stage.js').createStage> | null} */
let _stage = null
/** @type {any | null} */
let _playerSkel = null
/** @type {Map<string, any>} */
const _enemySkels = new Map()

// ——— 注册/生命周期（供 integration 使用） ———
export function initSpineBridge(stage) { _stage = stage || null }
export function registerPlayerSkeleton(skeleton) { _playerSkel = skeleton || null }
export function unregisterPlayerSkeleton() { _playerSkel = null }
export function registerEnemySkeleton(enemyId, skeleton) {
  if (!enemyId) return
  if (!skeleton) _enemySkels.delete(String(enemyId))
  else _enemySkels.set(String(enemyId), skeleton)
}
export function unregisterEnemySkeleton(enemyId) { if (enemyId) _enemySkels.delete(String(enemyId)) }

// ——— 只读查询 API（暴露给业务层） ———

/**
 * 取主角骨骼世界坐标。
 * @param {string} boneName
 * @returns {{x:number,y:number}|null}
 */
export function getPlayerBoneWorldPos(boneName) {
  if (!_playerSkel || !boneName) return null
  const sk = _playerSkel
  const want = String(boneName)
  const tries = [want, want.toLowerCase(), want.toUpperCase()]

  let bone = null
  try {
    if (typeof sk.findBone === 'function') {
      for (const n of tries) { bone = sk.findBone(n); if (bone) break }
      if (!bone && Array.isArray(sk.bones)) {
        const lw = want.toLowerCase()
        bone = sk.bones.find(b => String(b?.data?.name || b?.name || '').toLowerCase() === lw) || null
      }
    }
    if (!bone && typeof sk.findSlot === 'function') {
      let slot = null
      for (const n of tries) { slot = sk.findSlot(n); if (slot) break }
      if (!slot && Array.isArray(sk.slots)) {
        const lw = want.toLowerCase()
        slot = sk.slots.find(s => String(s?.data?.name || s?.name || '').toLowerCase() === lw) || null
      }
      if (slot && slot.bone) bone = slot.bone
    }
  } catch {}

  if (!bone) {
    // 兜底：AABB 中心或 skeleton 当前位置
    try {
      if (typeof sk.updateWorldTransform === 'function') sk.updateWorldTransform()
      if (typeof sk.getBounds === 'function' && typeof spine !== 'undefined') {
        const o = new spine.Vector2()
        const sz = new spine.Vector2()
        sk.getBounds(o, sz)
        return { x: o.x + 0.5 * sz.x, y: o.y + 0.5 * sz.y }
      }
    } catch {}
    return { x: Number(sk.x) || 0, y: Number(sk.y) || 0 }
  }
  return { x: Number(bone.worldX) || 0, y: Number(bone.worldY) || 0 }
}

/**
 * 取敌人骨骼世界坐标。
 * @param {string} enemyId
 * @param {string} boneName
 * @returns {{x:number,y:number}|null}
 */
export function getEnemyBoneWorldPos(enemyId, boneName) {
  if (!_stage || !enemyId || !boneName) return null
  const sk = _enemySkels.get(String(enemyId)) || null
  if (!sk) return null
  try { return _stage.getBoneViewXY(sk, String(boneName)) } catch { return null }
}

/**
 * 取敌人中心世界坐标（优先 AABB 中心，次选 skeleton.x/y）。
 * @param {string} enemyId
 * @returns {{x:number,y:number}}
 */
export function getEnemyCenterWorldPos(enemyId) {
  const sk = _enemySkels.get(String(enemyId)) || null
  if (!sk) return { x: 0, y: 0 }
  // AABB 中心近似
  try {
    if (typeof sk.updateWorldTransform === 'function') sk.updateWorldTransform()
    if (typeof sk.getBounds === 'function' && typeof spine !== 'undefined') {
      const offset = new spine.Vector2(0, 0)
      const size = new spine.Vector2(0, 0)
      sk.getBounds(offset, size)
      return { x: offset.x + 0.5 * size.x, y: offset.y + 0.5 * size.y }
    }
  } catch {}
  // 回退：依据宽高修正或直接使用当前位置
  try {
    const { w, h } = getSkeletonSize(sk)
    return { x: Number(sk.x) || 0, y: (Number(sk.y) || 0) + 0.5 * h }
  } catch { return { x: Number(sk.x) || 0, y: Number(sk.y) || 0 } }
}

/**
 * 世界坐标映射到屏幕 DOM 坐标（left/top）。
 * @param {number} x
 * @param {number} y
 * @returns {{left:number, top:number}}
 */
export function worldToScreen(x, y) {
  if (!_stage) return { left: 0, top: 0 }
  try { return _stage.viewToCssTopLeft({ x: Number(x) || 0, y: Number(y) || 0 }) } catch { return { left: 0, top: 0 } }
}

/**
 * 获取当前登记的敌人渲染列表快照（只读）。
 * 返回：[{ id: string, skeleton: any }]
 * 用途：供像素级命中遮罩/集成层使用；业务层请勿依赖渲染对象。
 * 自检说明：当触发 ENEMY/DEAD 时，调用 unregisterEnemySkeleton(enemyId) 即会使该敌人从列表移除。
 */
export function getEnemiesRenderableList() {
  return Array.from(_enemySkels.entries()).map(([id, skeleton]) => ({ id: String(id), skeleton }))
}

/**
 * 获取敌人 hit/hurt 多边形（world 坐标）。优先 BoundingBoxAttachment 名称或 slot 名包含 hit/hurt。
 * 点数 <3 返回 null。
 * @param {string} enemyId
 * @returns {Array<{x:number,y:number}>|null}
 */
export function getEnemyHitPolygonWorld(enemyId) {
  const sk = _enemySkels.get(String(enemyId)) || null
  if (!sk) return null
  try { if (typeof sk.updateWorldTransform === 'function') sk.updateWorldTransform() } catch {}
  try {
    const slots = Array.isArray(sk.slots) ? sk.slots : []
    const want = ['hit', 'hurt']
    const matchName = (nm) => {
      const s = String(nm || '').toLowerCase()
      return want.some(w => s.includes(w))
    }
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]
      if (!slot) continue
      const att = slot.attachment || null
      const slotName = (slot.data && slot.data.name) || slot.name || ''
      const attName = att && (att.name || att.data && att.data.name) || ''
      const prefer = matchName(attName) || matchName(slotName)
      if (!prefer) continue
      // 仅处理 BoundingBoxAttachment
      const isBBA = (typeof spine !== 'undefined') && (att instanceof spine.BoundingBoxAttachment || String(att?.type || att?.constructor?.name || '').toLowerCase().includes('boundingbox'))
      if (!isBBA) continue
      const world = []
      try {
        const bba = /** @type {any} */(att)
        const len = bba.worldVerticesLength || 0
        if (typeof bba.computeWorldVertices === 'function') bba.computeWorldVertices(slot, 0, len, world, 0, 2)
      } catch {}
      if (world.length >= 6) {
        const poly = []
        for (let k = 0; k < world.length; k += 2) poly.push({ x: Number(world[k]) || 0, y: Number(world[k + 1]) || 0 })
        if (poly.length >= 3) return poly
      }
    }
  } catch {}
  return null
}

/**
 * 敌人命中点（world）。优先命中骨骼点(hit/hurt)，其次 hit 多边形质心，再退回敌人中心。
 * @param {string} enemyId
 * @returns {{x:number,y:number}}
 */
export function getEnemyHitPointWorld(enemyId) {
  // 1) 命中骨骼点
  try {
    const p1 = getEnemyBoneWorldPos(enemyId, 'hit')
    if (p1) return p1
  } catch {}
  try {
    const p2 = getEnemyBoneWorldPos(enemyId, 'hurt')
    if (p2) return p2
  } catch {}
  // 2) 多边形质心
  try {
    const poly = getEnemyHitPolygonWorld(enemyId)
    if (Array.isArray(poly) && poly.length >= 3) {
      let sx = 0, sy = 0
      for (let i = 0; i < poly.length; i++) { sx += poly[i].x; sy += poly[i].y }
      const n = poly.length || 1
      return { x: sx / n, y: sy / n }
    }
  } catch {}
  // 3) 敌人中心
  return getEnemyCenterWorldPos(enemyId)
}
