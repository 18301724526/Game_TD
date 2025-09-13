// src/integration/enemy/stepper.js
// 单一职责：推进单个敌人的 FSM 与移动/分离，并更新 Overlay

import { applySwarmSeparation, applySlotSeparation } from './separation.js'
import { moveTowards, clamp, lerp } from './math.js'
import { pickAnim, setAnimIfChanged, findAnimDuration } from './anim-helpers.js'
import { updateOverlay } from './overlay.js'

/**
 * 生成 stepEnemy 函数（闭包携带舞台与常量/依赖）
 * @param {{
 *  stage:any,
 *  enemies:any[],
 *  clusterMode:'swarm_fixed_hero'|'slots',
 *  heroViewX:number,
 *  heroViewY:number,
 *  consts:{ Y_RANGE:number, stagingGap:number, ANCHOR_SHIFT_X:number, holdOffset:number, sepRadius:number, ARRIVE_X:number, ARRIVE_Y:number, epsX:number, epsY:number, overlapKeep:number, sepK:number, maxStep:number, neighborRadius:number },
 *  claimNearestFreeSlot: (fromY:number)=> (number|null)
 * }} ctx
 */
export function createEnemyStepper(ctx) {
  const { stage, enemies, clusterMode, heroViewX, heroViewY, consts, claimNearestFreeSlot } = ctx
  return function stepEnemy(e, dt) {
    const sk = e.skeleton
    const spd = e.cfg.walkSpeed

    if (clusterMode === 'swarm_fixed_hero') {
      const ax = e.anchor.ax
      const ay = e.anchor.ay
      const dx = ax - sk.x
      const dy = ay - sk.y
      const dist = Math.hypot(dx, dy)
      const nx = dist > 0 ? dx / dist : 0
      const ny = dist > 0 ? dy / dist : 0
      const arriveR = 120
      const slow = dist < arriveR ? (dist / arriveR) : 1
      const desiredVx = nx * spd * 1.0 * slow
      const desiredVy = ny * spd * 0.6 * slow
      e._vx = desiredVx
      e._vy = desiredVy
      sk.x += e._vx * dt
      sk.y += e._vy * dt

      applySwarmSeparation(enemies, e, { overlapKeep: consts.overlapKeep, sepK: consts.sepK, maxStep: consts.maxStep, neighborRadius: consts.neighborRadius })

      e.cooldown = Math.max(0, e.cooldown - dt)
      if (e.state === 'attack') {
        e._attackTimer = (e._attackTimer || 0) + dt
        if (e._attackTimer >= (e._attackDur || 0.5)) {
          e.state = 'idle'
          setAnimIfChanged(e, pickAnim(sk, ['idle','stand']), true)
        }
      } else {
        const pass = Math.abs(sk.x - ax) <= consts.epsX && Math.abs(sk.y - ay) <= consts.epsY && e.cooldown <= 0
        if (pass) {
          e.state = 'attack'
          const an = pickAnim(sk, ['attack','atk'])
          const dur = findAnimDuration(sk, an)
          e._attackName = an
          e._attackTimer = 0
          e._attackDur = dur
          e.cooldown = e.cfg.attackCD
          setAnimIfChanged(e, an, false)
        } else {
          if (e.cooldown > 0 && dist < arriveR) {
            sk.x = lerp(sk.x, ax, 0.2)
            sk.y = lerp(sk.y, ay, 0.2)
            e.state = 'idle'
            setAnimIfChanged(e, pickAnim(sk, ['idle','stand']), true)
          } else {
            e.state = 'walk'
            setAnimIfChanged(e, pickAnim(sk, ['walk','run']), true)
          }
        }
      }
    } else {
      if (e.slotIndex == null) {
        const targetY = clamp(e.spawnY, heroViewY - consts.Y_RANGE, heroViewY + consts.Y_RANGE)
        const tx = heroViewX + (e.cfg.attackRange || 80) + consts.stagingGap
        moveTowards(sk, tx, targetY, spd, dt, { limitX: tx })
        const claim = claimNearestFreeSlot(sk.y)
        if (claim != null) e.slotIndex = claim
        e.state = 'walk'
        setAnimIfChanged(e, pickAnim(sk, ['walk','run']), true)
      } else {
        const slotY = heroViewY // 实际 slotY 由 manager 提供；此处按 heroViewY 近似
        const ty = slotY
        const tx = heroViewX + (e.cfg.attackRange || 80) + consts.ANCHOR_SHIFT_X - consts.holdOffset
        moveTowards(sk, tx, ty, spd, dt, { limitX: tx })
        applySlotSeparation(enemies, e, consts.sepRadius)
        const atX = Math.abs(sk.x - tx) <= consts.ARRIVE_X
        const atY = Math.abs(sk.y - ty) <= consts.ARRIVE_Y
        e.cooldown = Math.max(0, e.cooldown - dt)
        if (atX && atY) {
          if (e.cooldown <= 0) {
            e.state = 'attack'
            e.cooldown = e.cfg.attackCD
            setAnimIfChanged(e, pickAnim(sk, ['attack','atk']), false)
          } else {
            e.state = 'idle'
            setAnimIfChanged(e, pickAnim(sk, ['idle','stand']), true)
          }
        } else {
          e.state = 'walk'
          setAnimIfChanged(e, pickAnim(sk, ['walk','run']), true)
        }
      }
    }

    if (e.overlay) updateOverlay(stage, e)
  }
}

