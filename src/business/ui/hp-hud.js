// src/business/ui/hp-hud.js
// 简易 HP HUD：监听 PLAYER/HP_CHANGED 与 PLAYER/DEAD，在页面左上角显示当前 HP。
import { on } from '../../core/event-bus.js'
import { EVT_PLAYER_HP_CHANGED, EVT_PLAYER_DEAD } from '../../core/types.js'
import { getPlayerState } from '../services/player-state.js'

let root = null
let unbind = null

function ensureDom() {
  if (root) return root
  const div = document.createElement('div')
  div.id = 'hp-hud'
  div.style.cssText = [
    'position:fixed','left:8px','top:8px','z-index:9998','pointer-events:none',
    'background:rgba(0,0,0,0.5)','color:#fff','padding:6px 10px','border-radius:4px',
    'font-family:monospace','font-size:12px','line-height:1.2'
  ].join(';')
  div.textContent = 'HP: -/-'
  document.body.appendChild(div)
  root = div
  return root
}

function render(hp, maxHP, dead) {
  const el = ensureDom()
  el.textContent = `HP: ${hp}/${maxHP}`
  el.style.background = dead ? 'rgba(180,0,0,0.7)' : 'rgba(0,0,0,0.5)'
}

export function bindHpHud() {
  if (unbind) return
  // 初始渲染
  try {
    const s = getPlayerState()
    render(s.hp, s.maxHP, s.dead)
  } catch {}
  const off1 = on(EVT_PLAYER_HP_CHANGED, ({ hp, maxHP }) => render(hp, maxHP, false))
  const off2 = on(EVT_PLAYER_DEAD, () => {
    const s = getPlayerState(); render(s.hp, s.maxHP, true)
  })
  unbind = () => { off1(); off2() }
}

export function hideHpHud() { if (root) root.style.display = 'none' }
export function showHpHud() { if (root) ensureDom().style.display = 'block' }

/* 自检：
// bindHpHud(); 观察左上角 HP: x/y。
// 触发 PLAYER/HP_CHANGED -> 数字变化；PLAYER/DEAD -> 背景变红。
*/

