// src/business/systems/projectile-ticker.js
// 单一职责：以舞台 ticker 推进引擎弹体，并对接敌人快照。

import { stepProjectiles } from '../../engine/combat/projectile-registry.js'
import { getEnemiesSnapshot } from '../../integration/enemy/enemy-bridge.js'

let _off = null

export function startProjectileTicker(stage) {
  if (!stage || typeof stage.addTicker !== 'function') return () => {}
  _off = stage.addTicker((dt) => {
    stepProjectiles(dt, { getEnemiesSnapshot })
  })
  return _off
}

export function stopProjectileTicker() {
  try { _off && _off() } catch {}
  _off = null
}

