// src/app/main.js
// 应用入口（业务胶水）：绑定重试与 UI，启动关卡。不引入渲染层。
import { bindLevelRestart, startLevel } from '../business/level/level-runtime.js'
import { bindGameOverPanel } from '../business/ui/gameover-panel.js'
import { bindHpHud } from '../business/ui/hp-hud.js'
import { on } from '../core/event-bus.js'
import { EVT_PLAYER_HP_CHANGED, EVT_PLAYER_DEAD } from '../core/types.js'
import { bootstrap } from './bootstrap.js'

async function main() {
  bindLevelRestart()
  bindGameOverPanel()
  bindHpHud()
  // 调试输出：观察 HP 变化与死亡事件
  on(EVT_PLAYER_HP_CHANGED, ({ hp, maxHP }) => console.log(`[HP] ${hp}/${maxHP}`))
  on(EVT_PLAYER_DEAD, (p) => console.log('[DEAD]', p))
  await startLevel('LEVEL_1')
  // 启动现有渲染舞台（集成层负责 Canvas/WebGL 创建与绘制）
  try { await bootstrap() } catch (e) { console.warn('[bootstrap] failed:', e) }
}

main().catch(err => console.error(err))
