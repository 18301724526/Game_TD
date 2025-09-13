// src/integration/hero/hero-manager.js
// 单一职责：从主角配置表生成主角视图（通过 stage 接口装配，不触碰渲染节点）
import { loadHeroes, getHeroById, getFirstHero } from '../../config/hero-config.js'
import { on } from '../../core/event-bus.js'
import { registerPlayerSkeleton, unregisterPlayerSkeleton } from '../spine-bridge.js'
import { setHeroViewPos } from './hero-bridge.js'
import { EVT_PLAYER_HP_CHANGED, EVT_PLAYER_DEAD } from '../../core/types.js'

/**
 * 生成主角：读取 CSV 后加载 Spine，创建 Player，按世界坐标投影到视图，并加入舞台。
 * - 日志：
 *   [hero] loaded <id>/<name> from <spineJson>
 *   [hero] world(x=..,y=..) -> view(x=..,y=..)
 * - 错误处理：资源缺失/加载失败 -> ERROR 并终止；动画名不存在 -> WARN（不中断）。
 * @param {ReturnType<import('../spine-stage.js').createStage>} stage
 * @param {string} [heroId]
 */
export async function spawnHero(stage, heroId) {
  try {
    const heroes = await loadHeroes('./config/主角配置表.csv')
    if (!heroes || heroes.length === 0) {
      console.error('[hero] ERROR: 主角配置为空或解析失败')
      return
    }

    const hero = heroId ? getHeroById(heroes, heroId) : getFirstHero(heroes)
    if (!hero) {
      console.error(`[hero] ERROR: 未找到主角配置(id=${heroId ?? 'N/A'})`)
      return
    }

    const { id, name, spineJson, defaultAnim, x, y } = hero
    if (!spineJson) {
      console.error(`[hero] ERROR: 缺少 spineJson (id=${id})`)
      return
    }
    console.log(`[hero] loaded ${id}/${name} from ${spineJson}`)

    // 通过 stage 加载 skeleton
    let loaded
    try {
      loaded = await stage.loadSpine(spineJson)
    } catch (e) {
      console.error(`[hero] ERROR: 资源加载失败: ${spineJson} (${e?.message || e})`)
      return
    }
    const skeleton = loaded.skeleton
    if (!skeleton) {
      console.error('[hero] ERROR: skeleton 为 null')
      return
    }

    // 创建 Spine 播放器（保证作用域内始终有定义，便于后续安全使用）
    let player = null
    try {
      player = stage.createPlayer(skeleton)
    } catch (e) {
      console.error('[hero] ERROR: createPlayer 失败:', e?.message || e)
      return
    }
    try { registerPlayerSkeleton(skeleton) } catch {}

    // 坐标映射：世界原点在屏幕中心
    const p = stage.worldToView(x, y)
    console.log(`[hero] world(x=${x},y=${y}) -> view(x=${p.x},y=${p.y})`)
    skeleton.x = p.x
    skeleton.y = p.y
    try { setHeroViewPos(p.x, p.y) } catch {}

    // 播放默认动画（若不存在则给出提示）
    const hasAnim = (() => {
      const anims = (skeleton && skeleton.data && skeleton.data.animations) || []
      return anims.some(a => a && a.name === defaultAnim)
    })()
    if (hasAnim && player && typeof player.play === 'function') {
      try { player.play(defaultAnim, true) } catch (e) { console.warn('[hero] WARN: 播放默认动画失败:', e?.message || e) }
    } else if (!hasAnim) {
      console.warn(`[hero] WARN: 动画不存在: ${defaultAnim}`)
    }

    // 加入舞台：按 y 值进行实时 z 排序
    stage.addActor({ skeleton, player, z: () => -skeleton.y, tag: 'hero' })

    // DOM Overlay：绑定 hp_bar 与 name
    const overlay = stage.ensureOverlayRoot?.() || null
    const UI_DEBUG = false // 调试开关：打印位置

    // 获取锚点
    const hasHpBone = !!stage.getBoneViewXY?.(skeleton, 'hp_bar')
    const hasNameBone = !!stage.getBoneViewXY?.(skeleton, 'name')
    console[hasHpBone ? 'log' : 'warn'](`[ui] bind hp_bar: ${hasHpBone ? 'ok' : 'missing'}`)
    console[hasNameBone ? 'log' : 'warn'](`[ui] bind name: ${hasNameBone ? 'ok' : 'missing'}`)

    if (!overlay) return // 无 overlay 容器则直接返回

    // 创建单人 HP 条（外框 + 内填充）
    /** @type {HTMLDivElement} */
    const hpBar = document.createElement('div')
    hpBar.style.position = 'absolute'
    hpBar.style.width = '80px'
    hpBar.style.height = '8px'
    hpBar.style.background = 'rgba(255,255,255,0.18)'
    hpBar.style.border = '1px solid rgba(255,255,255,0.35)'
    hpBar.style.borderRadius = '4px'
    hpBar.style.transform = 'translate(-50%, -100%)' // 以锚点为底部居中
    hpBar.style.boxSizing = 'border-box'
    const hpFill = document.createElement('div')
    hpFill.style.width = '100%'
    hpFill.style.height = '100%'
    hpFill.style.background = 'linear-gradient(90deg, #4caf50, #8bc34a)'
    hpFill.style.borderRadius = '3px'
    hpBar.appendChild(hpFill)

    // 名字（描边/阴影提高可读性）
    /** @type {HTMLDivElement} */
    const nameEl = document.createElement('div')
    nameEl.textContent = name || ''
    nameEl.style.position = 'absolute'
    nameEl.style.fontSize = '12px'
    nameEl.style.lineHeight = '12px'
    nameEl.style.color = '#fff'
    nameEl.style.textShadow = '0 1px 2px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)'
    nameEl.style.transform = 'translate(-50%, -100%)'

    if (hasHpBone) overlay.appendChild(hpBar)
    if (hasNameBone) overlay.appendChild(nameEl)
    // 绑定事件总线：根据玩家 HP 事件更新填充宽度
    setHeroHpFillTarget(hpFill)

    // 每帧跟随锚点移动
    const off = stage.onAfterFrame?.((dt) => {
      if (hasHpBone) {
        const p = stage.getBoneViewXY(skeleton, 'hp_bar')
        if (p) {
          const css = stage.viewToCssTopLeft(p)
          hpBar.style.left = `${css.left}px`
          hpBar.style.top = `${css.top - 10}px` // 略微上移到锚点上方
          if (UI_DEBUG) console.log(`[ui] pos hp_bar -> left=${css.left} top=${css.top}`)
        }
      }
      if (hasNameBone) {
        const p2 = stage.getBoneViewXY(skeleton, 'name')
        if (p2) {
          const css2 = stage.viewToCssTopLeft(p2)
          nameEl.style.left = `${css2.left}px`
          nameEl.style.top = `${css2.top - 16}px`
        }
      }
    })
    // On viewport resize, stage.resize handles canvas rect cache.
  } catch (e) {
    console.error('[hero] ERROR:', e)
  }
}

// 模块级：仅绑定一次事件监听，外部更新 hpFill 引用
let _hpFillEl = null
let _busUnbind = null

function setHeroHpFillTarget(el) {
  _hpFillEl = el
  if (_busUnbind) return
  const off1 = on(EVT_PLAYER_HP_CHANGED, ({ hp, maxHP }) => {
    if (!_hpFillEl) return
    const ratio = Math.max(0, Math.min(1, Number(maxHP) > 0 ? Number(hp) / Number(maxHP) : 0))
    _hpFillEl.style.width = `${(ratio * 100).toFixed(2)}%`
  })
  const off2 = on(EVT_PLAYER_DEAD, () => {
    if (_hpFillEl) _hpFillEl.style.width = '0%'
  })
  _busUnbind = () => { try { off1() } catch {}; try { off2() } catch {} }
}

// 浏览器生命周期：如有需要，在卸载时清理 Player 注册
try {
  if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', () => { try { unregisterPlayerSkeleton() } catch {} })
  }
} catch {}



