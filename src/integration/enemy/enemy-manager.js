import { loadCsvDualHeader } from '../../core/csv.js'
import { on } from '../../core/event-bus.js'
import { EVT_BATTLE_HIT } from '../../core/types.js'
import { loadEnemies, getEnemyById } from '../../config/enemy-config.js'
import { loadHeroes, getFirstHero } from '../../config/hero-config.js'
import { parseWaveGroups, createWaveScheduler } from './wave-scheduler.js'
import { publishEnemiesSnapshot, setEnemyDamageApplier } from './enemy-bridge.js'
import { disposeEnemyRenderable } from './overlay.js'
import { getSkeletonSize } from '../../render/spine/utils.js'
import { createSlots, claimNearestFreeSlot as claimSlot } from './slots.js'
import { spawnEnemyInstance } from './spawn-factory.js'
import { createEnemyStepper } from './stepper.js'

// Constants used by stepper and layout
import {
  BASE_W, BASE_H,
  slotGapY, stagingGap, holdOffset, sepRadius, Y_RANGE, ARRIVE_X, ARRIVE_Y,
  epsX, epsY, overlapKeep, sepK, maxStep, neighborRadius, ANCHOR_SHIFT_X,
} from './constants.js'

/**
 * Enemy manager: load configs, schedule waves, spawn/update/despawn enemies.
 * @param {ReturnType<import('../spine-stage.js').createStage>} stage
 */
export function createEnemyManager(stage) {
  const clusterMode = 'swarm_fixed_hero'

  /** @type {ReturnType<typeof createWaveScheduler> | null} */
  let wave = null
  /** @type {ReturnType<typeof getFirstHero> | null} */
  let heroCfg = null
  let heroViewX = BASE_W / 2
  let heroViewY = BASE_H / 2

  /** @type {Record<string, ReturnType<typeof getEnemyById>>} */
  const enemyIndex = {}
  /** @type {any[]} */
  const enemies = []
  /** @type {{ y: number, occ: any | null }[]} */
  let slots = []

  // Off hooks
  let offTicker = null
  let offBattleHit = null

  return { startLevel, update, dispose }

  async function startLevel(levelId) {
    // 1) Read level KV (dual-header CSV).
    const kv = await loadCsvDualHeader('./config/关卡配置表.csv')
    if (!kv || (kv['id'] && String(kv['id']).trim() !== String(levelId))) {
      console.warn(`[wave] WARN: level id mismatch: expected=${levelId} got=${kv && kv['id']}`)
    }
    const groups = parseWaveGroups(kv)
    wave = createWaveScheduler(groups)

    // 2) Load enemy configs and index by id
    const list = await loadEnemies('./config/敌人配置表.csv')
    for (const e of list) enemyIndex[e.id] = e

    // 3) Load hero (for positioning / clustering anchor)
    const heroes = await loadHeroes('./config/主角配置表.csv')
    heroCfg = getFirstHero(heroes) || null
    if (!heroCfg) throw new Error('No hero config found, cannot position enemies')
    const hv = stage.worldToView(heroCfg.x, heroCfg.y)
    heroViewX = hv.x
    heroViewY = hv.y

    // 4) Create slots (kept for compatibility even in swarm mode)
    slots = createSlots(heroViewY, Y_RANGE, slotGapY)

    // 5) Bind to stage ticker if available
    if (typeof stage.addTicker === 'function') {
      offTicker = stage.addTicker((dt) => update(dt))
    }

    // Register damage applier (called from battle-bridge)
    try {
      setEnemyDamageApplier((id, dmg) => {
        const e = enemies.find(x => String(x.id) === String(id))
        if (!e) return
        e.hp = Math.max(0, Number(e.hp) - Number(dmg || 0))
        if (e.overlay && Number(e.overlay.hpMax) > 0) {
          const ratio = Math.max(0, Math.min(1, e.hp / e.overlay.hpMax))
          try { e.overlay.hpFill.style.width = `${(ratio * 100).toFixed(2)}%` } catch {}
        }
        if (e.hp <= 0) e._dead = true
      })
    } catch {}

    // Subscribe BATTLE/HIT to reduce hp (engine emits hits)
    offBattleHit = on(EVT_BATTLE_HIT, (ev) => {
      if (!ev || !ev.targetId) return
      const e = enemies.find(x => String(x.id) === String(ev.targetId))
      if (!e) return
      e.hp = Math.max(0, Number(e.hp) - Number(ev.damage || 0))
      if (e.overlay && Number(e.overlay.hpMax) > 0) {
        const ratio = Math.max(0, Math.min(1, e.hp / e.overlay.hpMax))
        try { e.overlay.hpFill.style.width = `${(ratio * 100).toFixed(2)}%` } catch {}
      }
      if (e.hp <= 0) e._dead = true
    })
  }

  function dispose() {
    if (offTicker) { try { offTicker() } catch {} offTicker = null }
    if (offBattleHit) { try { offBattleHit() } catch {} offBattleHit = null }
    for (const e of enemies) eDispose(e)
    enemies.length = 0
  }

  async function spawnEnemy(enemyId) {
    const cfg = enemyIndex[enemyId]
    if (!cfg || !cfg.spineJson) {
      console.warn(`[wave] WARN: enemy config missing or no spineJson: ${enemyId}`)
      return
    }
    const inst = await spawnEnemyInstance({ stage, cfg, heroViewX, heroViewY, clusterMode })
    if (!inst) return
    if (clusterMode !== 'swarm_fixed_hero') inst.slotIndex = claimSlot(slots, inst.spawnY)
    stage.addActor(inst.zHolder)
    enemies.push(inst)
    console.log(`[wave] spawn id=${cfg.id} name=${cfg.name} json=${cfg.spineJson}`)
  }

  function update(dt) {
    if (!wave) return
    dt = Math.min(0.05, Math.max(0, dt || 0))

    // 1) update wave and spawn
    const ids = wave.update(dt)
    for (const id of ids) spawnEnemy(id)

    // 2) step enemies (FSM + movement)
    const stepEnemy = createEnemyStepper({
      stage,
      enemies,
      clusterMode,
      heroViewX,
      heroViewY,
      consts: { Y_RANGE, stagingGap, ANCHOR_SHIFT_X, holdOffset, sepRadius, ARRIVE_X, ARRIVE_Y, epsX, epsY, overlapKeep, sepK, maxStep, neighborRadius },
      claimNearestFreeSlot: (y) => claimSlot(slots, y)
    })
    for (let i = 0; i < enemies.length; i++) stepEnemy(enemies[i], dt)

    // 3) publish snapshot for hero-combat (projectile targeting etc.)
    try {
      const snap = enemies
        .filter(e => !e._dead)
        .map(e => {
          let w = 48, h = 48
          try { const s = getSkeletonSize(e.skeleton); w = s.w; h = s.h } catch {}
          const r = 0.22 * Math.min(w, h)
          return { id: String(e.id), x: Number(e.skeleton.x) || 0, y: Number(e.skeleton.y) || 0, r }
        })
      publishEnemiesSnapshot(snap)
    } catch {}

    // 4) clean up dead
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i]
      if (e._dead) {
        try { e.zHolder.skeleton = null; e.zHolder.player = null } catch {}
        eDispose(e)
        enemies.splice(i, 1)
      }
    }
  }

  function eDispose(e) {
    // run cleanups
    try {
      const list = Array.isArray(e._cleanups) ? e._cleanups.slice() : []
      for (const fn of list) { try { fn && fn() } catch {} }
      e._cleanups.length = 0
    } catch {}
    // dispose overlay/renderable
    try { disposeEnemyRenderable(String(e.id), e.overlay) } catch {}
  }
}
