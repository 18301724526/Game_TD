// src/integration/hero/hero-combat.js
// 鑱岃矗锛氭牴鎹富瑙掗厤缃┍鍔ㄦ櫘鏀诲彂灏勶紙鍙戝皠甯ч攣瀹氬脊閬擄級
// 绾︽潫锛氭椂閽熷綊涓€銆佺洰鏍囬€夋嫨涓庡皠绋嬭涔夌鍚堣鑼?import { loadHeroes, getFirstHero, getHeroById } from '../../config/hero-config.js'
import { emit } from '../../core/event-bus.js'
import { EVT_PROJECTILE_SPAWN } from '../../core/types.js'
import { getEnemiesRenderableList, getEnemyCenterWorldPos, getPlayerBoneWorldPos, getEnemyHitPointWorld } from '../spine-bridge.js'
import { getEnemiesSnapshot } from '../enemy/enemy-bridge.js'

export function createHeroCombat(stage, heroId) {
  let heroCfg = null
  let percent = 0
  let cd = 0
  let enabled = false
  let offTicker = null

  return { init, dispose }

  async function init() {
    const heroes = await loadHeroes('./config/主角配置表.csv')
    heroCfg = heroId ? getHeroById(heroes, heroId) : getFirstHero(heroes)
    if (!heroCfg) { console.error('[hero-combat] ERROR: 缂哄皯涓昏閰嶇疆'); return }
    if (!Number.isFinite(heroCfg.attackInterval) || heroCfg.attackInterval <= 0) {
      console.error('[hero-combat] ERROR: attackInterval 鏃犳晥'); return
    }
    if (!Number.isFinite(heroCfg.attackRange)) {
      console.error('[hero-combat] ERROR: attackRange 鏃犳晥'); return
    }
    if (!heroCfg.shootBone) { console.error('[hero-combat] ERROR: shootBone 缂哄け'); return }
    if (!heroCfg.arrowId) { console.error('[hero-combat] ERROR: arrowId 缂哄け'); return }

    percent = Math.max(0, Math.min(100, Number(heroCfg.attackRange) || 0)) / 100
    cd = 0
    enabled = true
    offTicker = stage.addTicker?.((dt) => update(dt)) || null
    console.log(`[hero-combat] online: attackRange=${heroCfg.attackRange} interval=${heroCfg.attackInterval}s`)
  }

  function dispose() {
    try { if (offTicker) offTicker() } catch {}
    offTicker = null
    enabled = false
  }

  function update(dt) {
    if (!enabled || !heroCfg) return
    const from = getPlayerBoneWorldPos(heroCfg.shootBone)
    if (!from) { console.error('[hero-combat] ERROR: 鏈壘鍒?shootBone'); return }

    dt = Number(dt)
    if (!Number.isFinite(dt) || dt <= 0) dt = 1 / 60
    if (dt > 5) dt = dt / 1000
    cd -= dt
    if (cd > 0) return

    const ar = Number(heroCfg.attackRange) || 0
    const rangePx = ar > 100 ? Math.max(0, ar) : Math.max(0, 1920 * Math.max(0, Math.min(100, ar)) / 100)

    const target = pickTargetFromWorld({ x: from.x, y: from.y }, rangePx)
    if (!target) return

    const dir = { vx: target.x - from.x, vy: target.y - from.y }
    const len = Math.hypot(dir.vx, dir.vy)
    if (len <= 0) { console.error('[hero-combat] ERROR: 鏃犳硶璁＄畻灏勫嚮鏂瑰悜'); return }
    dir.vx /= len; dir.vy /= len

    const dmg = Number(heroCfg.attack)
    const maxTravel = len
    console.log(`[FIRE] from=(${from.x.toFixed(1)},${from.y.toFixed(1)}) target=(${target.x.toFixed(1)},${target.y.toFixed(1)}) dist=${maxTravel.toFixed(1)}`)
    emit(EVT_PROJECTILE_SPAWN, {
      shooterId: 'player',
      arrowId: heroCfg.arrowId,
      from,
      velocity: dir,
      damage: Number.isFinite(dmg) && dmg > 0 ? dmg : 1,
      maxTravel
    })
    cd = heroCfg.attackInterval
  }
}

function pickTargetFromWorld(from, rangePx) {
  const FORWARD_ONLY = false
  const renderList = getEnemiesRenderableList()
  let best = null
  let bestDist = Infinity
  if (renderList && renderList.length) {
    for (const e of renderList) {
      const p = getEnemyHitPointWorld(e.id)
      if (!p) continue
      const dx = p.x - from.x
      if (FORWARD_ONLY && dx <= 0) continue
      const d = Math.hypot(p.x - from.x, p.y - from.y)
      if (d <= rangePx && d < bestDist) { bestDist = d; best = p }
    }
    if (best) return best
  }
  const snap = getEnemiesSnapshot() || []
  for (const e of snap) {
    const p = { x: Number(e.x) || 0, y: Number(e.y) || 0 }
    const dx = p.x - from.x
    if (FORWARD_ONLY && dx <= 0) continue
    const d = Math.hypot(p.x - from.x, p.y - from.y)
    if (d <= rangePx && d < bestDist) { bestDist = d; best = p }
  }
  return best
}


