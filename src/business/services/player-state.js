// src/business/services/player-state.js
// 玩家状态服务：集中管理玩家 HP 与死亡标记；业务层纯数据容器。
import { loadPlayerConfig } from './config-service.js'

/** @typedef {{ attack?: number, attackInterval?: number, attackRange?: number, shootBone?: string, arrowId?: string, [k: string]: any }} PlayerExtra */

/** @type {{ maxHP: number, hp: number, dead: boolean } & PlayerExtra | null} */
let state = null

/** 返回当前只读状态快照 */
export function getPlayerState() {
  if (!state) {
    // 未初始化时提供默认安全值（不抛异常，便于上层兜底）
    return { maxHP: 100, hp: 100, dead: false }
  }
  // 返回浅拷贝避免外部修改内部对象
  return { ...state }
}

/** 设置当前 HP（会被 0..maxHP 夹紧） */
export function setHP(hp) {
  if (!state) initPlayerState(100)
  const maxHP = state.maxHP
  const next = Math.max(0, Math.min(maxHP, Number(hp) || 0))
  state.hp = next
  if (next === 0) state.dead = true
}

/** 标记死亡 */
export function markDead() {
  if (!state) initPlayerState(100)
  state.dead = true
  state.hp = 0
}

/** 是否死亡 */
export function isDead() {
  return !!(state && state.dead)
}

/**
 * 初始化玩家状态。
 * - 若未传 maxHP 或其为非数字，则从配置表读取。
 * - 允许注入额外字段（攻击力、射击骨骼等）并保存在状态中。
 * @param {number=} maxHP
 * @param {PlayerExtra=} extra
 */
export async function initPlayerState(maxHP, extra) {
  let resolvedMax = Number(maxHP)
  let resolvedExtra = extra || {}

  if (!Number.isFinite(resolvedMax)) {
    try {
      const cfg = await loadPlayerConfig()
      resolvedMax = Number(cfg.hp) || 100
      resolvedExtra = {
        attack: cfg.attack,
        attackInterval: cfg.attackInterval,
        attackRange: cfg.attackRange,
        shootBone: cfg.shootBone,
        arrowId: cfg.arrowId,
        ...resolvedExtra,
      }
    } catch {
      resolvedMax = 100
    }
  }

  state = {
    maxHP: Math.max(1, Math.floor(resolvedMax)),
    hp: Math.max(1, Math.floor(resolvedMax)),
    dead: false,
    ...resolvedExtra,
  }
  return getPlayerState()
}

/* 自检用例（思路）：
// 1) 直接注入：
// await initPlayerState(50, { attack: 10 })
// getPlayerState() -> { maxHP:50, hp:50, dead:false, attack:10 }
// setHP(5); isDead() -> false
// setHP(0); isDead() -> true
// 2) 从配置读取：
// await initPlayerState(); // 未传 maxHP，则内部调用 loadPlayerConfig()
// getPlayerState() 中 hp/maxHP 应等于配置 hp
*/

