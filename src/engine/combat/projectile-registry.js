// src/engine/combat/projectile-registry.js
// 单一职责：管理弹体数据（生成/推进/命中/清理），不引用渲染。输入/输出为视图坐标。
// 命中：优先使用注入的 testHit；否则采用敌人半径近似（圆形碰撞）。命中时发 PROJECTILE/HIT。

import { emit } from '../../core/event-bus.js'
import { EVT_PROJECTILE_HIT } from '../../core/types.js'

// TTL 默认 3s；速度默认 900（像素/秒）
export const DEFAULT_TTL = 3
// 兼容旧集成层：保留 MAX_PROJECTILE_LIFETIME 导出，等同于默认 TTL
export const MAX_PROJECTILE_LIFETIME = DEFAULT_TTL
export const DEFAULT_SPEED = 900

/** @typedef {{ id:string, x:number, y:number, vx:number, vy:number, speed:number, life:number, ttl:number }} Projectile */

/** @type {Projectile[]} */
const _list = []
let _nextId = 1
const uid = () => `p_${_nextId++}`

/**
 * 生成一个弹体（视图坐标）。
 * @param {{ x:number, y:number, vx:number, vy:number, speed?:number, ttl?:number }} p
 * @returns {string} projectileId
 */
export function spawnProjectile(p) {
  const x = Number(p?.x) || 0
  const y = Number(p?.y) || 0
  let vx = Number(p?.vx) || 0
  let vy = Number(p?.vy) || 0
  const len = Math.hypot(vx, vy)
  if (!(len > 0)) return ''
  vx /= len; vy /= len
  const speed = Number(p?.speed) > 0 ? Number(p.speed) : DEFAULT_SPEED
  const ttl = Number(p?.ttl)
  const lifeMax = Number.isFinite(ttl) && ttl > 0 ? ttl : DEFAULT_TTL
  const id = uid()
  _list.push({ id, x, y, vx, vy, speed, life: 0, ttl: lifeMax })
  return id
}

/** 清空所有弹体 */
export function clearProjectiles() { _list.length = 0 }

/**
 * 推进所有弹体并进行命中判定。
 * @param {number} dt 秒
 * @param {{ getEnemiesSnapshot: ()=>Array<{id:string,x:number,y:number,r:number}>, testHit?: (proj:{x:number,y:number}, enemies:Array<{id:string,x:number,y:number,r:number}>)=> (string|null|undefined) }} deps
 */
export function stepProjectiles(dt, deps) {
  const dT = Math.max(0, Math.min(0.05, Number(dt) || 0))
  if (!_list.length) return
  const getEnemiesSnapshot = deps && typeof deps.getEnemiesSnapshot === 'function' ? deps.getEnemiesSnapshot : null
  if (!getEnemiesSnapshot) return
  const enemies = getEnemiesSnapshot() || []
  const hasTest = deps && typeof deps.testHit === 'function'

  for (let i = _list.length - 1; i >= 0; i--) {
    const p = _list[i]
    p.life += dT
    if (p.life >= p.ttl) { _list.splice(i, 1); continue }

    // 推进
    p.x += p.vx * p.speed * dT
    p.y += p.vy * p.speed * dT

    // 命中：优先 testHit
    let hitId = null
    if (hasTest) {
      try { hitId = deps.testHit({ x: p.x, y: p.y }, enemies) || null } catch { hitId = null }
    }
    if (!hitId) {
      // 圆半径近似
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j]
        const dx = p.x - e.x
        const dy = p.y - e.y
        const r = Number(e.r) > 0 ? Number(e.r) : 0
        if (dx * dx + dy * dy <= r * r) { hitId = e.id; break }
      }
    }
    if (hitId) {
      emit(EVT_PROJECTILE_HIT, { projectileId: p.id, targetId: hitId })
      _list.splice(i, 1)
    }
  }
}

/** 仅用于调试：返回弹体浅拷贝列表 */
export function __debugListProjectiles() { return _list.slice() }
