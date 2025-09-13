// src/integration/enemy/separation.js
// 单一职责：敌人之间的分离/避免重叠逻辑

import { getSkeletonSize } from '../../render/spine/utils.js'

function boundsRadius(e) {
  try {
    const { w, h } = getSkeletonSize(e.skeleton)
    return 0.5 * Math.min(w, h) * 0.5
  } catch { return 12 }
}

/**
 * swarm 模式分离：允许一定重叠，超出阈值时按邻居半径推开
 * @param {Array<any>} enemies
 * @param {any} e 当前个体（含 skeleton）
 * @param {{ overlapKeep:number, sepK:number, maxStep:number, neighborRadius:number }} cfg
 */
export function applySwarmSeparation(enemies, e, cfg) {
  const a = e.skeleton
  const ri = boundsRadius(e)
  for (let j = 0; j < enemies.length; j++) {
    const o = enemies[j]
    if (o === e) continue
    const b = o.skeleton
    const dx = a.x - b.x
    const dy = a.y - b.y
    const d = Math.hypot(dx, dy)
    if (d <= 0 || d > cfg.neighborRadius) continue
    const rj = boundsRadius(o)
    const dMin = (1 - cfg.overlapKeep) * (ri + rj)
    if (d < dMin) {
      const nx = dx / d
      const ny = dy / d
      let sx = nx * cfg.sepK
      let sy = ny * cfg.sepK
      sx = Math.max(-cfg.maxStep, Math.min(cfg.maxStep, sx * 0.5))
      sy = Math.max(-cfg.maxStep, Math.min(cfg.maxStep, sy))
      a.x += sx
      a.y += sy
    }
  }
}

/**
 * 槽位模式分离：同/邻近槽之间按半径推开（仅 Y 轴）
 * @param {Array<any>} enemies
 */
export function applySlotSeparation(enemies, e, radius) {
  const sk = e.skeleton
  for (let i = 0; i < enemies.length; i++) {
    const o = enemies[i]
    if (o === e) continue
    const si = e.slotIndex
    const oi = o.slotIndex
    if (si == null || oi == null) continue
    if (Math.abs(si - oi) > 1) continue
    const dy = sk.y - o.skeleton.y
    const ady = Math.abs(dy)
    if (ady > 0 && ady < radius) {
      const push = (radius - ady) * 0.5
      sk.y += dy > 0 ? push : -push
    }
  }
}

