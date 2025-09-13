// src/business/agents/battle-bridge.js
// 单一职责：桥接弹体命中到敌人伤害结算，并对外发布 BATTLE/HIT。

import { on, emit } from '../../core/event-bus.js'
import { EVT_PROJECTILE_HIT, EVT_BATTLE_HIT } from '../../core/types.js'
import { applyDamageToEnemy } from '../../integration/enemy/enemy-bridge.js'
import { getPlayerState } from '../services/player-state.js'

let _off = null

export function bindBattleBridge() {
  if (_off) return _off
  _off = on(EVT_PROJECTILE_HIT, (ev) => {
    if (!ev || !ev.targetId) return
    const dmg = Math.max(0, Number(getPlayerState().attack) || 0)
    applyDamageToEnemy(ev.targetId, dmg)
    emit(EVT_BATTLE_HIT, { attackerId: 'player', targetId: ev.targetId, damage: dmg })
  })
  return _off
}

export function unbindBattleBridge() {
  try { _off && _off() } catch {}
  _off = null
}

