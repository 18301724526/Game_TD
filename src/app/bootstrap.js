// src/app/bootstrap.js
// 改动：调整顺序，先 spawnHero，再启用 projMgr 和 heroCombat

import { getLevelConfig } from '../integration/level-loader.js'
import { createStage } from '../integration/spine-stage.js'
import { spawnHero } from '../integration/hero/hero-manager.js'
import { initSpineBridge } from '../integration/spine-bridge.js'
import { createEnemyManager } from '../integration/enemy/enemy-manager.js'
import { getLevelId } from '../business/level-id-source.js'
import { on } from '../core/event-bus.js'
import { EVT_LEVEL_RESTART } from '../core/types.js'
import { createProjectileManager } from '../integration/projectile/projectile-manager.js'
import { createHeroCombat } from '../integration/hero/hero-combat.js'

export async function bootstrap() {
  const levelId = await getLevelId()
  const config = await getLevelConfig(levelId)

  const mountEl = document.getElementById('stage')
  if (!mountEl) throw new Error('#stage mount element not found')

  let stage = await createStage(config, mountEl)
  stage.start()
  try { initSpineBridge(stage) } catch {}

  // 先生成主角
  try { await spawnHero(stage /* , '某id' */) } catch {}

  // 再启用箭矢与普攻
  let projMgr = createProjectileManager(stage)
  try { await projMgr.init() } catch (e) { console.warn('[bootstrap] WARN: projectile manager init skipped:', e?.message || e) }
  let heroCombat = createHeroCombat(stage)
  try { await heroCombat.init() } catch (e) { console.warn('[bootstrap] WARN: hero combat init skipped:', e?.message || e) }

  // 敌人管理器
  let enemyMgr = null
  try {
    enemyMgr = createEnemyManager(stage)
    await enemyMgr.startLevel('1_1')
  } catch (e) {
    console.warn('[enemy] WARN: enemy manager init failed:', e && e.message ? e.message : e)
  }

  let onResize = () => stage.resize()
  const offRestart = on(EVT_LEVEL_RESTART, async () => {
    try { enemyMgr && enemyMgr.dispose() } catch {}
    try { window.removeEventListener('resize', onResize) } catch {}
    try { projMgr && projMgr.dispose() } catch {}
    try { heroCombat && heroCombat.dispose() } catch {}
    try { stage && stage.dispose && stage.dispose() } catch {}

    stage = await createStage(config, mountEl)
    stage.start()
    try { await spawnHero(stage) } catch {}

    try {
      enemyMgr = createEnemyManager(stage)
      await enemyMgr.startLevel(String(config.id || '1_1'))
    } catch (e) {
      console.warn('[enemy] restart failed:', e && e.message ? e.message : e)
    }

    onResize = () => stage.resize()
    window.addEventListener('resize', onResize)

    try { projMgr = createProjectileManager(stage); await projMgr.init() } catch (e) { console.warn('[bootstrap] WARN: projectile manager reinit skipped:', e?.message || e) }
    try { heroCombat = createHeroCombat(stage); await heroCombat.init() } catch (e) { console.warn('[bootstrap] WARN: hero combat reinit skipped:', e?.message || e) }
  })

  window.addEventListener('resize', onResize)

  return {
    stage,
    dispose: () => {
      try { enemyMgr && enemyMgr.dispose() } catch {}
      try { window.removeEventListener('resize', onResize) } catch {}
      try { offRestart && offRestart() } catch {}
      try { projMgr && projMgr.dispose() } catch {}
      try { heroCombat && heroCombat.dispose() } catch {}
      try { stage.dispose && stage.dispose() } catch {}
    }
  }
}
