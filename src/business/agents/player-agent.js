// src/business/agents/player-agent.js
// PlayerAgent：监听战斗打击事件，扣减玩家 HP 并广播状态变化。严格业务层实现。
import { on, emit } from '../../core/event-bus.js'
import { EVT_BATTLE_HIT, EVT_PLAYER_DEAD, EVT_PLAYER_HP_CHANGED } from '../../core/types.js'
import { applyDamage } from '../../engine/combat/damage.js'
import { getPlayerState, setHP, markDead, isDead } from '../services/player-state.js'

export class PlayerAgent {
  constructor() {
    this._unsub = null
  }

  init() {
    if (this._unsub) return
    this._unsub = on(EVT_BATTLE_HIT, payload => {
      if (!payload || payload.targetId !== 'player') return

      const { attackerId, damage } = payload
      const s = getPlayerState()
      const resist = Number(s.resist) || 0 // 预留：若状态里有抗性

      const { hp: newHp } = applyDamage(s.hp, Number(damage) || 0, resist)
      const wasDead = isDead()
      setHP(newHp)

      const current = getPlayerState()
      emit(EVT_PLAYER_HP_CHANGED, { hp: current.hp, maxHP: current.maxHP })

      if (!wasDead && current.hp === 0) {
        markDead()
        emit(EVT_PLAYER_DEAD, { sourceId: attackerId })
      }
    })
  }

  destroy() {
    if (this._unsub) {
      this._unsub()
      this._unsub = null
    }
  }
}

/* 自检事件流示例（思路）：
// const agent = new PlayerAgent(); await initPlayerState(10); agent.init();
// emit('BATTLE/HIT', { attackerId:'e1', targetId:'player', damage: 7 })
// -> 应收到 PLAYER/HP_CHANGED { hp:3, maxHP:10 }
// 再次 emit 7 -> PLAYER/HP_CHANGED { hp:0, maxHP:10 } 且随后 PLAYER/DEAD { sourceId:'e1' }
*/
