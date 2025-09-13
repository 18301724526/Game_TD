// src/render/spine/utils.js
// 职责：封装对官方 Spine 3.8 API 的常用读/写操作，供上层（integration）调用。
// 仅在本层直接访问全局 spine 对象。

function ensureSpine() {
  if (typeof spine === 'undefined') {
    throw new Error('spine global not found. Ensure spine-core.js & spine-webgl.js are loaded')
  }
}

/**
 * 让 Spine 文件坐标 (0,0) 对齐到画布几何中心。
 * - 优先骨骼 'origin'，否则 root bone
 * - 使用 Bone.localToWorld 计算偏移
 * @param {any} skeleton spine.Skeleton 实例
 * @param {number} viewportW 画布像素宽
 * @param {number} viewportH 画布像素高
 */
export function centerSkeleton(skeleton, viewportW, viewportH) {
  if (!skeleton) return
  ensureSpine()
  try {
    if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()

    const anchor = (typeof skeleton.findBone === 'function' && skeleton.findBone('origin')) ||
                   (typeof skeleton.getRootBone === 'function' && skeleton.getRootBone()) ||
                   null
    if (anchor && typeof anchor.localToWorld === 'function') {
      const p = new spine.Vector2(0, 0)
      anchor.localToWorld(p)
      const targetX = viewportW / 2
      const targetY = viewportH / 2
      const dx = targetX - p.x
      const dy = targetY - p.y
      skeleton.x = (skeleton.x || 0) + dx
      skeleton.y = (skeleton.y || 0) + dy
      if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()
      return
    }
  } catch (e) {
    console.warn('centerSkeleton: using fallback center due to error:', e)
  }
  skeleton.x = viewportW / 2
  skeleton.y = viewportH / 2
}

/**
 * 读取 Skeleton 的当前包围盒大小（世界坐标系，单位同 skeleton）。
 * 优先使用 Skeleton.getBounds，其次退化为 data.width/height，再退默认。
 * @param {any} skeleton spine.Skeleton 实例
 * @returns {{ w:number, h:number }}
 */
export function getSkeletonSize(skeleton) {
  if (!skeleton) return { w: 48, h: 48 }
  ensureSpine()
  try {
    if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()
    if (typeof skeleton.getBounds === 'function') {
      const offset = new spine.Vector2(0, 0)
      const size = new spine.Vector2(0, 0)
      skeleton.getBounds(offset, size)
      const w = Math.max(1, size.x || (skeleton?.data?.width ?? 48))
      const h = Math.max(1, size.y || (skeleton?.data?.height ?? 48))
      return { w, h }
    }
  } catch (e) {
    console.warn('getSkeletonSize: fallback due to error:', e)
  }
  const w = Math.max(1, skeleton?.data?.width ?? 48)
  const h = Math.max(1, skeleton?.data?.height ?? 48)
  return { w, h }
}

/**
 * 将局部点 (x,y) 映射到骨骼世界坐标。
 * @param {any} skeleton spine.Skeleton 实例
 * @param {string} boneName 目标骨骼名
 * @param {number} x 局部 X（默认 0）
 * @param {number} y 局部 Y（默认 0）
 * @returns {{ x:number, y:number }|null}
 */
export function localToWorldOnBone(skeleton, boneName, x = 0, y = 0) {
  if (!skeleton) return null
  ensureSpine()
  try {
    if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()
    const b = typeof skeleton.findBone === 'function' ? skeleton.findBone(String(boneName)) : null
    if (!b || typeof b.localToWorld !== 'function') return null
    const p = new spine.Vector2(x, y)
    b.localToWorld(p)
    return { x: p.x, y: p.y }
  } catch {
    return null
  }
}

/**
 * 将 Skeleton 以等比方式缩放到视口内（contain/cover），默认 contain。
 * - 使用 getBounds 测量当前姿态大小
 * - 基于 skeleton.scaleX/scaleY 反推出未缩放大小
 * @param {any} skeleton spine.Skeleton 实例
 * @param {number} viewportW 可视宽
 * @param {number} viewportH 可视高
 * @param {{ mode?: 'contain'|'cover', padding?: number }} [options]
 */
export function scaleSkeletonToViewport(skeleton, viewportW, viewportH, options) {
  if (!skeleton) return
  ensureSpine()
  const mode = options?.mode || 'contain'
  const pad = Math.max(0, options?.padding || 0)
  try {
    if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()
    const offset = new spine.Vector2(0, 0)
    const size = new spine.Vector2(0, 0)
    skeleton.getBounds(offset, size)
    let baseW = size.x
    let baseH = size.y
    const curSX = skeleton.scaleX || 1
    const curSY = skeleton.scaleY || 1
    if (curSX !== 0) baseW = baseW / curSX
    if (curSY !== 0) baseH = baseH / curSY
    if (!(baseW > 0) || !(baseH > 0)) return
    const availW = Math.max(0, viewportW - pad * 2)
    const availH = Math.max(0, viewportH - pad * 2)
    if (availW === 0 || availH === 0) return
    const sW = availW / baseW
    const sH = availH / baseH
    const s = mode === 'cover' ? Math.max(sW, sH) : Math.min(sW, sH)
    skeleton.scaleX = s
    skeleton.scaleY = s
    if (typeof skeleton.updateWorldTransform === 'function') skeleton.updateWorldTransform()
  } catch (e) {
    console.warn('scaleSkeletonToViewport: skipped due to error:', e)
  }
}

