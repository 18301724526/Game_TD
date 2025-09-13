// src/integration/projectile/projectile-manager.js
// 鑱岃矗锛氱洃鍚彂灏勪簨浠讹紝鐢熸垚/鎺ㄨ繘/閿€姣佸脊浣擄紱涓庢覆鏌撳眰瑙ｈ€︼紝鍑犱綍鍛戒腑鍦?world 鍧愭爣瀹屾垚

import { on, emit } from '../../core/event-bus.js'
import { EVT_PROJECTILE_SPAWN, EVT_PROJECTILE_HIT, EVT_BATTLE_HIT } from '../../core/types.js'
import { loadArrows, getArrowById } from '../../config/arrow-config.js'
import { getEnemiesRenderableList, getEnemyCenterWorldPos, getEnemyHitPolygonWorld } from '../spine-bridge.js'
import { getEnemiesSnapshot } from '../enemy/enemy-bridge.js'
import { MAX_PROJECTILE_LIFETIME } from '../../engine/combat/projectile-registry.js'
import { segmentIntersectsPolygon, segmentIntersectsCircle } from './geom.js'

/**
 * @param {ReturnType<import('../spine-stage.js').createStage>} stage
 */
export function createProjectileManager(stage) {
  /** @type {Record<string, ReturnType<typeof getArrowById>>} */
  const arrowIndex = {}
  /** @type {Projectile[]} */
  const list = []
  let tickerOff = null
  let spawnOff = null

  return { init, dispose }

  async function init() {
    const arrows = await loadArrows('./config/箭矢配置表.csv')
    for (const a of arrows) arrowIndex[a.id] = a

    spawnOff = on(EVT_PROJECTILE_SPAWN, async (ev) => {
      try { await spawn(ev) } catch (e) { console.error('[proj] spawn error:', e) }
    })
    tickerOff = stage.addTicker?.((dt) => update(dt)) || null
  }

  function dispose() {
    try { if (spawnOff) spawnOff() } catch {}
    try { if (tickerOff) tickerOff() } catch {}
    for (const p of list) pDispose(p)
    list.length = 0
  }

  async function spawn(ev) {
    const { arrowId, from, velocity } = ev || {}
    if (!arrowId) { console.error('[proj] ERROR: missing arrowId'); return }
    const cfg = arrowIndex[String(arrowId)]
    if (!cfg) { console.error(`[proj] ERROR: arrowId not found: ${arrowId}`); return }
    if (!cfg.spineJson) { console.error('[proj] ERROR: arrow.spineJson missing'); return }
    const speed = Number(cfg.speed)
    if (!Number.isFinite(speed)) { console.error('[proj] ERROR: arrow.speed invalid'); return }

    const { skeleton } = await stage.loadSpine(cfg.spineJson)
    const player = stage.createPlayer(skeleton)
    skeleton.x = Number(from?.x) || 0
    skeleton.y = Number(from?.y) || 0
    try { player.play(pickAnim(skeleton, ['fly','idle']), true) } catch {}

    /** @type {Projectile} */
    const p = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      cfg,
      skeleton,
      player,
      zHolder: { skeleton, player, z: () => -skeleton.y, tag: 'proj' },
      vx: Number(velocity?.vx) || 0,
      vy: Number(velocity?.vy) || 0,
      speed,
      alive: true,
      radius: 18,
      dmg: Number(ev?.damage) || 0,
      life: 0,
      traveled: 0,
      maxTravel: Number.isFinite(ev?.maxTravel) ? Number(ev.maxTravel) : Infinity,
    }
    const len = Math.hypot(p.vx, p.vy)
    if (len <= 0) { console.error('[proj] ERROR: invalid velocity'); return }
    p.vx /= len; p.vy /= len

    stage.addActor(p.zHolder)
    list.push(p)
  }

  function update(dt) {
    dt = Number(dt)
    if (!Number.isFinite(dt) || dt <= 0) dt = 1 / 60
    const W = 1920, H = 1080

    // 鏋勫缓鏁屼汉鍗婂緞蹇収绱㈠紩锛堢敤浜庡渾褰㈣繎浼硷級
    let snap = []
    try { snap = getEnemiesSnapshot() || [] } catch {}
    const rIndex = {}
    for (let i = 0; i < snap.length; i++) { const e = snap[i]; rIndex[String(e.id)] = Number(e.r) || 24 }

    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i]
      if (!p.alive) { list.splice(i, 1); continue }
      p.life += dt
      if (p.life >= MAX_PROJECTILE_LIFETIME) { pDispose(p); list.splice(i, 1); continue }

      const stepX = p.vx * p.speed * dt
      const stepY = p.vy * p.speed * dt
      const startX = p.skeleton.x
      const startY = p.skeleton.y
      const endX = startX + stepX
      const endY = startY + stepY
      const moveLen = Math.hypot(stepX, stepY)

      const a = { x: startX, y: startY }
      const b = { x: endX, y: endY }
      let hitId = null

      // hit 澶氳竟褰細segment vs polygon
      const renderList = getEnemiesRenderableList()
      for (let k = 0; k < renderList.length; k++) {
        const id = String(renderList[k].id)
        const poly = getEnemyHitPolygonWorld(id)
        if (poly && poly.length >= 3) {
          if (segmentIntersectsPolygon(a, b, poly)) { hitId = id; break }
        }
      }
      // 閫€鍖栵細segment vs circle
      if (!hitId) {
        for (let k = 0; k < renderList.length; k++) {
          const id = String(renderList[k].id)
          const c = getEnemyCenterWorldPos(id)
          let rPx = rIndex[id]
          if (!Number.isFinite(rPx) || rPx <= 0) rPx = 24
          const pxPerWorldX = 1
          const rWorld = rPx / Math.max(pxPerWorldX, 1e-6)
          if (segmentIntersectsCircle(a, b, c, rWorld)) { hitId = id; break }
        }
      }

      if (hitId) {
        console.log(`[HIT] enemyId=${hitId} dmg=${p.dmg}`)
        emit(EVT_PROJECTILE_HIT, { projectileId: p.id, targetId: hitId })
        emit(EVT_BATTLE_HIT, { attackerId: 'player', targetId: hitId, damage: p.dmg || 0 })
        pDispose(p)
        list.splice(i, 1)
        continue
      }

      // 鎺ㄨ繘
      p.skeleton.x = endX
      p.skeleton.y = endY
      p.traveled += moveLen
      if (p.traveled >= p.maxTravel) { console.log(`[RECYCLE] traveled=${p.traveled.toFixed(1)} max=${p.maxTravel.toFixed(1)} reason=range`); pDispose(p); list.splice(i, 1); continue }

      if (p.skeleton.x < -200 || p.skeleton.x > W + 200 || p.skeleton.y < -200 || p.skeleton.y > H + 200) {
        console.log(`[RECYCLE] traveled=${p.traveled.toFixed(1)} max=${p.maxTravel.toFixed(1)} reason=oob`)
        pDispose(p); list.splice(i, 1); continue
      }
    }
  }
}

function pDispose(p) {
  try { p.zHolder.skeleton = null; p.zHolder.player = null } catch {}
}

function listAnims(skeleton) {
  const anims = (skeleton && skeleton.data && skeleton.data.animations) || []
  return anims.map(a => (a && a.name) ? String(a.name) : '').filter(Boolean)
}

function pickAnim(skeleton, candidates) {
  const names = listAnims(skeleton)
  if (names.length === 0) return ''
  for (const c of candidates) {
    const i = names.find(n => n.toLowerCase() === String(c).toLowerCase())
    if (i) return i
  }
  for (const c of candidates) {
    const i = names.find(n => n.toLowerCase().includes(String(c).toLowerCase()))
    if (i) return i
  }
  return names[0]
}

/**
 * @typedef {Object} Projectile
 * @property {string} id
 * @property {{ id:string, name:string, spineJson:string, type:string, speed:number }} cfg
 * @property {any} skeleton
 * @property {import('../../render/spine/player.js').SpinePlayer} player
 * @property {{ skeleton:any, player:any, z:number|(()=>number), tag?:string }} zHolder
 * @property {number} vx
 * @property {number} vy
 * @property {number} speed
 * @property {number} radius
 * @property {number} life
 * @property {number} dmg
 * @property {boolean} alive
 */


