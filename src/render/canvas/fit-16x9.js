// 单一职责：将 canvas 按 16:9 比例适配到容器内，设置像素尺寸与 CSS 偏移
// 层级：render/canvas（不读取业务数据，不触碰 Spine）

import { measure16x9 } from '../../core/viewport.js'

/**
 * 使用 measure16x9 结果设置 canvas.width/height 与 CSS left/top。
 * 不管理 DPR；如需 DPR 适配，请在独立的 viewport 管理模块中处理。
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} container
 */
export function fitCanvas(canvas, container) {
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('fitCanvas: 参数 canvas 必须是 HTMLCanvasElement')
  }
  if (!container || typeof container.clientWidth !== 'number') {
    throw new Error('fitCanvas: 参数 container 无效，需为可测量尺寸的 HTMLElement')
  }

  const cw = container.clientWidth || 0
  const ch = container.clientHeight || 0
  const { w, h, x, y } = measure16x9(cw, ch)

  // 设置绘图缓冲区尺寸（影响渲染分辨率）
  canvas.width = w
  canvas.height = h

  // 设置视觉定位（容器建议 position: relative）
  canvas.style.left = `${x}px`
  canvas.style.top = `${y}px`

  // 保持由 CSS 决定缩放策略；此处不设 CSS 宽高，避免与 DPR 管理冲突
}

/* 手动验证清单（最小）
1) container 尺寸为 1920x1080：canvas.width/height = 1920/1080，left/top = 0/0。
2) container 尺寸为 1280x800（更宽）：结果以高为基，h=800，w=1422（≈800*16/9），居中偏移 x>0，y=0。
3) container 尺寸为 900x1200（更窄）：结果以宽为基，w=900，h=506（≈900*9/16），居中偏移 y>0，x=0。
4) 传入非法元素（如 null）抛出明确错误；不触碰 Spine 或业务对象。
*/

