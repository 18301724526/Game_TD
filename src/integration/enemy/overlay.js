// src/integration/enemy/overlay.js
// 单一职责：敌人 Overlay（HP 条/名字）的创建与更新/销毁

import { unregisterEnemySkeleton } from '../spine-bridge.js'

/**
 * 创建敌人 Overlay（hpBar/nameEl）并返回引用
 */
export function makeOverlayForEnemy(stage, skeleton, name, hpMax) {
  const overlayRoot = stage.ensureOverlayRoot?.()
  if (!overlayRoot) return null

  const hpBar = document.createElement('div')
  hpBar.style.position = 'absolute'
  hpBar.style.width = '60px'
  hpBar.style.height = '6px'
  hpBar.style.background = 'rgba(255,255,255,0.18)'
  hpBar.style.border = '1px solid rgba(255,255,255,0.35)'
  hpBar.style.borderRadius = '3px'
  hpBar.style.transform = 'translate(-50%, -100%)'
  hpBar.style.boxSizing = 'border-box'
  const hpFill = document.createElement('div')
  hpFill.style.width = '100%'
  hpFill.style.height = '100%'
  hpFill.style.background = 'linear-gradient(90deg, #f44336, #ff9800)'
  hpFill.style.borderRadius = '2px'
  hpBar.appendChild(hpFill)

  const nameEl = document.createElement('div')
  nameEl.textContent = name || ''
  nameEl.style.position = 'absolute'
  nameEl.style.fontSize = '11px'
  nameEl.style.lineHeight = '11px'
  nameEl.style.color = '#fff'
  nameEl.style.textShadow = '0 1px 2px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)'
  nameEl.style.transform = 'translate(-50%, -100%)'

  const hasHpBone = !!stage.getBoneViewXY?.(skeleton, 'hp_bar')
  const hasNameBone = !!stage.getBoneViewXY?.(skeleton, 'name')
  console[hasHpBone ? 'log' : 'warn'](`[ui] bind hp_bar: ${hasHpBone ? 'ok' : 'missing'}`)
  console[hasNameBone ? 'log' : 'warn'](`[ui] bind name: ${hasNameBone ? 'ok' : 'missing'}`)

  overlayRoot.appendChild(hpBar)
  overlayRoot.appendChild(nameEl)

  return { hpBar, hpFill, nameEl, hasHpBone, hasNameBone, hpMax }
}

/**
 * 每帧更新 Overlay 位置与血量显示
 */
export function updateOverlay(stage, e) {
  const { overlay, skeleton } = e
  if (!overlay) return
  const headOffset = { x: skeleton.x, y: skeleton.y + 120 }
  if (overlay.hasHpBone) {
    const p = stage.getBoneViewXY(skeleton, 'hp_bar') || headOffset
    const css = stage.viewToCssTopLeft(p)
    overlay.hpBar.style.left = `${css.left}px`
    overlay.hpBar.style.top = `${css.top - 6}px`
    const ratio = Math.max(0, Math.min(1, e.hp / (overlay.hpMax || 1)))
    overlay.hpFill.style.width = `${ratio * 100}%`
  }
  if (overlay.hasNameBone) {
    const p2 = stage.getBoneViewXY(skeleton, 'name') || headOffset
    const css2 = stage.viewToCssTopLeft(p2)
    overlay.nameEl.style.left = `${css2.left}px`
    overlay.nameEl.style.top = `${css2.top - 14}px`
  }
}

/**
 * 销毁敌人的 Overlay 并从桥接注销渲染体
 */
export function disposeEnemyRenderable(enemyId, overlay) {
  try { if (overlay?.hpBar?.parentNode) overlay.hpBar.parentNode.removeChild(overlay.hpBar) } catch {}
  try { if (overlay?.nameEl?.parentNode) overlay.nameEl.parentNode.removeChild(overlay.nameEl) } catch {}
  try { unregisterEnemySkeleton(String(enemyId)) } catch {}
}

