// src/integration/enemy/math.js
// 单一职责：通用数学/移动辅助

/**
 * 朝目标点移动（带可选 X 轴限制），Y 方向系数略小以营造更自然移动
 */
export function moveTowards(sk, tx, ty, spd, dt, opts) {
  const limitX = opts && typeof opts.limitX === 'number' ? opts.limitX : undefined
  const dx = tx - sk.x
  const dy = ty - sk.y
  const stepX = Math.sign(dx) * Math.min(Math.abs(dx), spd * dt)
  const stepY = Math.sign(dy) * Math.min(Math.abs(dy), (spd * 0.6) * dt)
  sk.x += stepX
  sk.y += stepY
  if (typeof limitX === 'number') {
    if (dx < 0 && sk.x < limitX) sk.x = limitX
    if (dx > 0 && sk.x > limitX) sk.x = limitX
  }
}

export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)) }
export function lerp(a, b, t) { return a + (b - a) * t }

