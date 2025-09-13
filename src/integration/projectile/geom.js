// src/integration/projectile/geom.js
// 纯几何工具：线段-多边形/圆 相交测试

/**
 * 线段与多边形是否相交（包含端点在内/穿过/在线上）
 * @param {{x:number,y:number}} a
 * @param {{x:number,y:number}} b
 * @param {Array<{x:number,y:number}>} poly
 */
export function segmentIntersectsPolygon(a, b, poly) {
  if (!Array.isArray(poly) || poly.length < 3) return false
  if (pointInPolygon(a, poly) || pointInPolygon(b, poly)) return true
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const c = poly[j]
    const d = poly[i]
    if (segmentsIntersect(a, b, c, d)) return true
  }
  return false
}

/**
 * 线段与圆是否相交
 * @param {{x:number,y:number}} a
 * @param {{x:number,y:number}} b
 * @param {{x:number,y:number}} c 圆心
 * @param {number} r 半径
 */
export function segmentIntersectsCircle(a, b, c, r) {
  const abx = b.x - a.x
  const aby = b.y - a.y
  const acx = c.x - a.x
  const acy = c.y - a.y
  const ab2 = abx * abx + aby * aby
  if (ab2 <= 1e-12) return (acx * acx + acy * acy) <= r * r
  let t = (acx * abx + acy * aby) / ab2
  if (t < 0) t = 0; else if (t > 1) t = 1
  const px = a.x + t * abx
  const py = a.y + t * aby
  const dx = px - c.x
  const dy = py - c.y
  return (dx * dx + dy * dy) <= r * r
}

function segmentsIntersect(a, b, c, d) {
  const o1 = orient(a, b, c)
  const o2 = orient(a, b, d)
  const o3 = orient(c, d, a)
  const o4 = orient(c, d, b)
  if (o1 * o2 < 0 && o3 * o4 < 0) return true
  if (o1 === 0 && onSeg(a, c, b)) return true
  if (o2 === 0 && onSeg(a, d, b)) return true
  if (o3 === 0 && onSeg(c, a, d)) return true
  if (o4 === 0 && onSeg(c, b, d)) return true
  return false
}

function orient(a, b, c) {
  const v = (b.y - a.y) * (c.x - b.x) - (b.x - a.x) * (c.y - b.y)
  if (Math.abs(v) < 1e-9) return 0
  return v > 0 ? 1 : -1
}

function onSeg(a, b, c) {
  return Math.min(a.x, c.x) - 1e-9 <= b.x && b.x <= Math.max(a.x, c.x) + 1e-9 &&
         Math.min(a.y, c.y) - 1e-9 <= b.y && b.y <= Math.max(a.y, c.y) + 1e-9
}

/**
 * 点在多边形内（射线法）
 * @param {{x:number,y:number}} p
 * @param {Array<{x:number,y:number}>} poly
 */
export function pointInPolygon(p, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y
    const xj = poly[j].x, yj = poly[j].y
    const intersect = ((yi > p.y) !== (yj > p.y)) && (p.x < (xj - xi) * (p.y - yi) / ((yj - yi) || 1e-12) + xi)
    if (intersect) inside = !inside
  }
  return inside
}

