// src/integration/enemy/anim-helpers.js
// 单一职责：敌人动画相关的纯函数工具。

function listAnims(skeleton) {
  const anims = (skeleton && skeleton.data && skeleton.data.animations) || []
  return anims.map(a => (a && a.name) ? String(a.name) : '').filter(Boolean)
}

/**
 * 在候选名中挑选最佳动画名（精确匹配→子串匹配→第一个）
 * @param {any} skeleton
 * @param {string[]} candidates
 */
export function pickAnim(skeleton, candidates) {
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
 * 若动画发生变化则设置播放。
 * @param {{ player: any, _animName?: string, _animLoop?: boolean }} e
 */
export function setAnimIfChanged(e, name, loop) {
  if (!name) return
  if (e._animName === name && !!e._animLoop === !!loop) return
  try { e.player.play(name, !!loop) } catch {}
  e._animName = name
  e._animLoop = !!loop
}

/**
 * 查找动画时长，失败时返回 0.5s 兜底。
 * @param {any} skeleton
 */
export function findAnimDuration(skeleton, name) {
  try {
    const anims = (skeleton && skeleton.data && skeleton.data.animations) || []
    const a = anims.find(x => x && String(x.name).toLowerCase() === String(name).toLowerCase())
    const dur = a && typeof a.duration === 'number' ? a.duration : NaN
    return Number.isFinite(dur) ? dur : 0.5
  } catch { return 0.5 }
}

