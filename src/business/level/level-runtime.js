// src/business/level/level-runtime.js
// 关卡运行与重试：集中创建/销毁 agents，处理 LEVEL/RESTART 重开。
import { on } from '../../core/event-bus.js'
import { EVT_LEVEL_RESTART } from '../../core/types.js'
import { loadPlayerConfig } from '../services/config-service.js'
import { initPlayerState } from '../services/player-state.js'
import { PlayerAgent } from '../agents/player-agent.js'

let currentLevelId = ''
const cleanups = []
let unbindRestart = null

function runCleanups() {
  while (cleanups.length) {
    try { const fn = cleanups.pop(); fn && fn() } catch {}
  }
}

/** 收集关卡重开前需执行的清理函数 */
export function registerOnRestart(fn) { cleanups.push(fn) }

/** 绑定 LEVEL/RESTART：清理并按当前关卡 id 重启 */
export function bindLevelRestart() {
  if (unbindRestart) return
  unbindRestart = on(EVT_LEVEL_RESTART, async () => {
    runCleanups()
    if (currentLevelId) await startLevel(currentLevelId)
  })
}

/** 启动关卡：初始化玩家状态并创建基础 agents（示例敌人） */
export async function startLevel(levelId) {
  currentLevelId = String(levelId)

  const playerCfg = await loadPlayerConfig()
  await initPlayerState(playerCfg.hp, {
    attack: playerCfg.attack,
    attackInterval: playerCfg.attackInterval,
    attackRange: playerCfg.attackRange,
    shootBone: playerCfg.shootBone,
    arrowId: playerCfg.arrowId,
  })

  const player = new PlayerAgent()
  player.init()
  registerOnRestart(() => player.destroy())

  // 敌人攻击由集成层 enemy-manager 驱动并通过事件总线上报；此处不再创建业务层定时器。
}

/* 自检流程：
// bindLevelRestart(); await startLevel('LEVEL_1')
// 敌人按配置定时造成伤害 -> HP 降至 0 -> UI 弹窗（需配合 gameover-panel 绑定）
// 点击“重试” -> 触发 LEVEL/RESTART -> runCleanups() -> startLevel(currentLevelId) 重置 HP，且不叠加旧定时器
*/
