// src/business/agents/enemy-agent.js
// 敌人代理：按配置驱动定时对玩家造成伤害（仅事件，不访问玩家状态/渲染）。
import { emit } from '../../core/event-bus.js'
import { EVT_BATTLE_HIT } from '../../core/types.js'
import { loadEnemiesConfig } from '../services/config-service.js'

export class EnemyAgent {
  /** @param {string} enemyId */
  constructor(enemyId) {
    this.id = enemyId
    this._timer = null
  }

  async init() {
    const list = await loadEnemiesConfig()
    const cfg = list.find(e => e.id === this.id)
    if (!cfg) {
      console.warn(`[EnemyAgent] config not found for ${this.id}`)
      return
    }
    const dmg = Number(cfg.dmg) || 1
    const cdSec = Number(cfg.attackCD) || 1
    const intervalMs = Math.max(100, Math.floor(cdSec * 1000))

    if (this._timer) clearInterval(this._timer)
    this._timer = setInterval(() => {
      emit(EVT_BATTLE_HIT, { attackerId: this.id, targetId: 'player', damage: dmg })
    }, intervalMs)
  }

  destroy() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
    }
  }
}

/* 自检：
// const a1 = new EnemyAgent('id_2001'); await a1.init(); // 应以配置的 attackCD 周期 emit BATTLE/HIT，damage 为对应 dmg
// const a2 = new EnemyAgent('id_2002'); await a2.init(); // 另一个不同节奏/伤害
// 调用 a1.destroy()/a2.destroy() 应停止发射事件
*/

