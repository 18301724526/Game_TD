// src/integration/spine-collision-mask.js
// 像素级命中遮罩（ID Buffer / Alpha Mask）——简化实现：提供接口与回退近似。
// 目标：不改变主渲染管线；作为第二渲染通道（离屏）。
// 当前版本：提供 API 形状与近似 hitTestCircle/AABB 缩放 0.6 的 fallback；
// 后续可替换为 FBO + flat color shader + readPixels 的像素级实现。

import { getSkeletonSize } from '../render/spine/utils.js'

/** @type {WebGLRenderingContext|WebGL2RenderingContext|null} */
let _gl = null
/** 视口信息（CSS->画布像素换算用） */
let _viewport = { width: 1920, height: 1080, dpr: 1 }
/** @type {number} 节流帧间隔：每 N 帧重绘一次遮罩 */
let _throttleN = 2
let _frameCount = 0

// FBO 资源（占位，后续接入像素级实现时启用）
let _fbo = null

// 当前帧用于采样的敌人渲染列表（由 renderCollisionMask 注入）
/** @type {Array<{ id:string, skeleton:any }>} */
let _currentList = []

export function initCollisionMask(gl, viewport) {
  _gl = gl || null
  _viewport = { width: viewport?.width || 1920, height: viewport?.height || 1080, dpr: viewport?.dpr || 1 }
  // TODO: 创建 FBO/纹理/着色器，用纯色编码敌人 ID（id2rgba/rgba2id）。
}

/**
 * 每帧/每 tick 渲染遮罩：当前为占位，默认使用 fallback。
 * @param {Array<{ id:string, skeleton:any }>} [enemiesRenderableList]
 */
export function renderCollisionMask(enemiesRenderableList) {
  _frameCount++
  if ((_frameCount % _throttleN) !== 0) return
  // 仅接收由 integration 维护的列表，禁止读取业务层数据结构
  _currentList = Array.isArray(enemiesRenderableList) ? enemiesRenderableList : []
  // TODO: 使用 _fbo 绑定 + 清屏 + 遍历敌人以扁平色绘制（忽略纹理采样）。
  // 当前版本无需实际绘制，fallback 在取样阶段使用 AABB 近似。
}

/** 将 id 映射到 RGBA（0..255）。示意，像素级实现时使用。 */
export function id2rgba(id) {
  const h = hash32(String(id)) >>> 0
  return [ (h) & 0xFF, (h>>>8) & 0xFF, (h>>>16) & 0xFF, 0xFF ]
}

/** 从 RGBA 反解 id（需配合可逆编码）。当前实现为占位。 */
export function rgba2id(r, g, b, a) {
  if (a !== 0xFF) return null
  return null // 真实实现需维护 id->color 映射表
}

/**
 * 采样单点：像素级实现应 readPixels 取 FBO；当前回退到圆形/AABB 近似。
 * 坐标系：传入屏幕 CSS 像素（left/top），内部按 DPR 映射至画布像素。
 * @param {number} xLeft
 * @param {number} yTop
 * @returns {string|null}
 */
export function sampleMaskAtScreen(xLeft, yTop) {
  // fallback：使用 renderCollisionMask 注入的渲染列表，做近似碰撞（AABB*0.6）
  const list = _currentList
  // CSS -> 画布坐标：left 从左、top 从上；stage 坐标 y↑，canvas 原点左下
  const cx = xLeft * (_viewport.width / (_viewport.width * _viewport.dpr)) * _viewport.dpr
  const cyCanvasBottomUp = _viewport.height - yTop * (_viewport.height / (_viewport.height * _viewport.dpr)) * _viewport.dpr
  for (let i = 0; i < list.length; i++) {
    const { id, skeleton } = list[i]
    if (!skeleton) continue
    const { w, h } = getSkeletonSize(skeleton)
    const rw = 0.6 * w
    const rh = 0.6 * h
    const cx0 = Number(skeleton.x) || 0
    const cy0 = Number(skeleton.y) || 0
    const hit = (Math.abs(cx - cx0) <= rw * 0.5) && (Math.abs(cyCanvasBottomUp - cy0) <= rh * 0.5)
    if (hit) return String(id)
  }
  return null
}

/**
 * 批量采样：返回与 points 等长的数组。
 * @param {Array<{x:number,y:number}>} points 屏幕 CSS 坐标
 */
export function sampleManyScreen(points) {
  return points.map(p => sampleMaskAtScreen(p.x, p.y))
}

export function disposeCollisionMask() {
  // TODO: 删除 FBO/纹理等资源
  _fbo = null
  _gl = null
}

// ——— 工具 ———
function hash32(str) {
  let h = 2166136261 >>> 0
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h += h << 13; h ^= h >>> 7; h += h << 3; h ^= h >>> 17; h += h << 5
  return h >>> 0
}
