// 单一职责：以固定基准分辨率 1920x1080 管理 16:9 画布缩放与居中
// 层级：render/canvas（不触碰业务或 Spine，仅处理 Canvas 尺寸/CSS）

/**
 * 将 canvas 的像素缓冲区固定为 baseW x baseH（默认 1920x1080），
 * 通过 CSS 尺寸在 container 内等比缩放并居中，保持 16:9。
 * - 不根据 DPR 改变像素缓冲区，严格固定分辨率；
 * - 仅修改 canvas.width/height 与 style.width/height/left/top；
 * - 不设置 style.transform，避免后续坐标/拾取混淆。
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} container
 * @param {{ baseW?: number, baseH?: number }} [options]
 */
export function fitCanvasFixed16x9(canvas, container, options) {
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('fitCanvasFixed16x9: canvas 必须是 HTMLCanvasElement')
  }
  if (!container || typeof container.clientWidth !== 'number') {
    throw new Error('fitCanvasFixed16x9: container 无效，需为可测量尺寸的 HTMLElement')
  }

  const baseW = Math.max(1, options?.baseW || 1920)
  const baseH = Math.max(1, options?.baseH || 1080)

  // 固定像素分辨率
  if (canvas.width !== baseW) canvas.width = baseW
  if (canvas.height !== baseH) canvas.height = baseH

  const cw = container.clientWidth
  const ch = container.clientHeight
  if (cw <= 0 || ch <= 0) {
    // 容器不可见时，最小化 CSS 占位
    canvas.style.width = '0px'
    canvas.style.height = '0px'
    canvas.style.left = '0px'
    canvas.style.top = '0px'
    return
  }

  const s = Math.min(cw / baseW, ch / baseH)
  const viewW = Math.round(baseW * s)
  const viewH = Math.round(baseH * s)
  const offsetX = Math.floor((cw - viewW) / 2)
  const offsetY = Math.floor((ch - viewH) / 2)

  canvas.style.width = `${viewW}px`
  canvas.style.height = `${viewH}px`
  canvas.style.left = `${offsetX}px`
  canvas.style.top = `${offsetY}px`
}

/* 手动验证清单
1) 浏览器窗口为 1920x1080：canvas.width/height=1920/1080，CSS 宽高填满，无偏移。
2) 窗口更宽（如 2560x1080）：CSS 按高度缩放并居中，两侧留黑边；比例保持 16:9。
3) 窗口更窄（如 1280x1440）：CSS 按宽度缩放并居中，上下留黑边；比例保持 16:9。
4) 调整窗口大小时，视觉区域始终为 16:9，内部像素分辨率稳定 1920x1080。
*/

