// src/integration/enemy/spawn-factory.js
// 单一职责：生成敌人实例（加载资源、初值、overlay、事件绑定）

import { pickAnim, setAnimIfChanged } from './anim-helpers.js'
import { makeOverlayForEnemy } from './overlay.js'
import { registerEnemySkeleton } from '../spine-bridge.js'
import { emit } from '../../core/event-bus.js'
import { EVT_BATTLE_HIT } from '../../core/types.js'

const BASE_W = 1920
const spawnMargin = 100

/**
 * 生成并返回敌人实例（不加入舞台/列表，由调用方负责）
 * @param {{ stage:any, cfg:any, heroViewX:number, heroViewY:number, clusterMode:'swarm_fixed_hero'|'slots' }} ctx
 */
export async function spawnEnemyInstance(ctx) {
  const { stage, cfg, heroViewX, heroViewY, clusterMode } = ctx
  let loaded
  try { loaded = await stage.loadSpine(cfg.spineJson) } catch (e) {
    console.warn(`[wave] WARN: 资源加载失败：${cfg.spineJson}`)
    return null
  }
  const skeleton = loaded.skeleton
  const player = stage.createPlayer(skeleton)

  // 出生点（右侧越界）
  const centerX = BASE_W / 2
  const spawnX = centerX + spawnMargin + BASE_W / 2
  const spawnY = heroViewY + (Math.random() * 600 - 300)
  skeleton.x = spawnX
  skeleton.y = spawnY

  // 初始动画
  setAnimIfChanged({ player, skeleton, _animName: '' }, pickAnim(skeleton, ['walk','run']), true)

  // 锚点（swarm）
  let anchor = null
  if (clusterMode === 'swarm_fixed_hero') {
    const ox = (Math.random() * 200 - 100)
    const oy = (Math.random() * 200 - 100)
    const ax = heroViewX - (cfg.attackRange || 80) + 200 + ox
    const ay = heroViewY + oy
    anchor = { ax, ay, ox, oy }
  }

  const inst = ({
    id: cfg.id,
    cfg,
    skeleton,
    player,
    zHolder: { skeleton, player, z: () => -skeleton.y, tag: 'enemy' },
    state: 'walk',
    hp: cfg.health,
    hpMax: cfg.health,
    cooldown: 0,
    slotIndex: clusterMode === 'swarm_fixed_hero' ? null : null,
    spawnY,
    overlay: makeOverlayForEnemy(stage, skeleton, cfg.name, cfg.health),
    _animName: 'walk',
    _animLoop: true,
    anchor,
    _vx: 0,
    _vy: 0,
    _bounds: null,
    _cleanups: [],
  })

  try { registerEnemySkeleton(String(inst.id), skeleton) } catch {}

  try {
    const off = player.onEvent?.((entry, ev) => {
      const name = String(ev?.data?.name || '').toLowerCase()
      if (name === 'hit' && inst.state === 'attack') {
        emit(EVT_BATTLE_HIT, { attackerId: inst.id, targetId: 'player', damage: inst.cfg.dmg })
      }
    })
    if (off) inst._cleanups.push(() => { try { off() } catch {} })
  } catch {}

  return inst
}

