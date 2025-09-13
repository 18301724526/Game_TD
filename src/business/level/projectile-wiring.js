// src/business/level/projectile-wiring.js
// 业务层胶水：为关卡装配像素采样命中（integration 掩码 + 引擎弹体）
// 约束：不直接 import 渲染；仅调用 integration 封装的适配器与引擎层 API

import { initCollisionMask, renderCollisionMask, sampleMaskAtScreen, disposeCollisionMask } from '../../integration/spine-collision-mask.js'
import { worldToScreen, getEnemiesRenderableList } from '../../integration/spine-bridge.js'
import { on, emit } from '../../core/event-bus.js'
import { EVT_PROJECTILE_HIT, EVT_BATTLE_HIT } from '../../core/types.js'
import { startProjectileRegistry, stopProjectileRegistry, stepProjectiles } from '../../engine/combat/projectile-registry.js'

/**
 * 关卡装配：注入碰撞依赖与弹道像素采样时序
 * - 时序：renderMask → stepProjectiles → sample
 * - 当敌人快速移动/骨骼复杂时，也能基于渲染掩码像素采样精准命中
 * @param {ReturnType<import('../../integration/spine-stage.js').createStage>} stage
 * @returns {() => void} 清理函数（用于 LEVEL/RESTART）
 */
export function wireProjectileSampling(stage) {
  if (!stage) return () => {}
  // 初始化 mask（fallback，无需 gl），并启动弹体注册
  try { initCollisionMask(null, { width: 1920, height: 1080, dpr: (typeof window!== 'undefined' && window.devicePixelRatio) ? window.devicePixelRatio : 1 }) } catch {}
  try { startProjectileRegistry() } catch {}

  // 帧循环：先渲染/刷新掩码，再推进弹体并进行像素采样检测
  const off = stage.addTicker?.((dt) => {
    try { renderCollisionMask(getEnemiesRenderableList()) } catch {}
    try {
      stepProjectiles(dt, {
        worldToScreen: (x, y) => {
          const p = worldToScreen(x, y)
          return { left: p.left, top: p.top }
        },
        sampleMaskAtScreen,
      })
    } catch {}
  }) || (() => {})

  // 事件映射：将 PROJECTILE/HIT 转换为 BATTLE/HIT（target=enemies）
  // 说明：保持流程不变，命中层来自像素采样，仅确保 enemyId 贯通
  const offHit = on(EVT_PROJECTILE_HIT, (e) => {
    if (!e || !e.targetId) return
    emit(EVT_BATTLE_HIT, { attackerId: e.projectileId || 'projectile', targetId: e.targetId, damage: e.damage || 1 })
  })

  // 重启/退出时清理
  return () => { try { off() } catch {}; try { offHit && offHit() } catch {}; try { stopProjectileRegistry() } catch {}; try { disposeCollisionMask() } catch {} }
}
