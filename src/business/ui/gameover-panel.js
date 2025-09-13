// src/business/ui/gameover-panel.js
// 简易“游戏失败”面板：监听 PLAYER/DEAD 显示，点击“重试”发 LEVEL/RESTART。
import { on, emit } from '../../core/event-bus.js'
import { EVT_PLAYER_DEAD, EVT_LEVEL_RESTART } from '../../core/types.js'

let root = null
let unbind = null

function ensureDom() {
  if (root) return root
  const div = document.createElement('div')
  div.id = 'gameover-panel'
  div.style.cssText = [
    'position:fixed', 'inset:0', 'display:none', 'align-items:center', 'justify-content:center',
    'background:rgba(0,0,0,0.6)', 'z-index:9999', 'color:#fff', 'font-family:sans-serif'
  ].join(';')

  const box = document.createElement('div')
  box.style.cssText = 'background:#222;padding:24px 28px;border-radius:8px;min-width:240px;text-align:center'

  const title = document.createElement('div')
  title.textContent = '游戏失败'
  title.style.cssText = 'font-size:20px;margin-bottom:16px'

  const btn = document.createElement('button')
  btn.textContent = '重试'
  btn.style.cssText = 'padding:8px 16px;font-size:14px;cursor:pointer;border:none;border-radius:4px;background:#e74c3c;color:#fff'
  btn.onclick = () => { emit(EVT_LEVEL_RESTART, {}); hide() }

  box.appendChild(title)
  box.appendChild(btn)
  div.appendChild(box)
  document.body.appendChild(div)
  root = div
  return root
}

export function show() { ensureDom().style.display = 'flex' }
export function hide() { if (ensureDom()) root.style.display = 'none' }

export function bindGameOverPanel() {
  if (unbind) return
  const off = on(EVT_PLAYER_DEAD, () => show())
  unbind = () => { off() }
}

/* 自检：
// bindGameOverPanel(); emit('PLAYER/DEAD', {}); // 面板显示
// 点击“重试”按钮 -> emit('LEVEL/RESTART', {}) 并隐藏面板
*/

