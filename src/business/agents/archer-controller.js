// src/business/agents/archer-controller.js
// 业务层：每隔 attackInterval 秒在 attackRange 内选择最近敌人，调用引擎弹体生成。
// 约束：不引用渲染；通过 hero/enemy 适配器和引擎纯函数交互。

import { getHeroViewPos } from '../../integration/hero/hero-bridge.js'
import { getEnemiesSnapshot } from '../../integration/enemy/enemy-bridge.js'
import { spawnProjectile } from '../../engine/combat/projectile-registry.js'
import { getPlayerState } from '../services/player-state.js'

let _off = null
let _cd = 0

function pickNearestWithin(pos, enemies, range) {
  let best = null
  let bestDist = Infinity
  for (const e of enemies) {
    const dx = e.x - pos.x
    const dy = e.y - pos.y
    const d = Math.hypot(dx, dy)
    if (d <= range && d < bestDist) { best = e; bestDist = d }
  }
  return best
}

export function init(stage) {
  if (!stage || typeof stage.addTicker !== 'function') return () => {}
  _cd = 0
  _off = stage.addTicker((dt) => {
    const s = getPlayerState()
    const cd = Math.max(0, Number(s.attackInterval) || 0)
    const range = Math.max(0, Number(s.attackRange) || 0)
    const speed = Number(s.projectileSpeed) > 0 ? Number(s.projectileSpeed) : 900
    _cd = Math.max(0, _cd - (dt || 0))
    if (_cd > 0) return

    const hero = getHeroViewPos()
    const enemies = getEnemiesSnapshot()
    const target = pickNearestWithin(hero, enemies, range)
    if (!target) return
    const dx = target.x - hero.x
    const dy = target.y - hero.y
    const len = Math.hypot(dx, dy)
    if (!(len > 0)) return
    const vx = dx / len
    const vy = dy / len
    spawnProjectile({ x: hero.x, y: hero.y, vx, vy, speed, ttl: 3 })
    _cd = cd
  })
  return _off
}

export function destroy() {
  try { _off && _off() } catch {}
  _off = null
}
