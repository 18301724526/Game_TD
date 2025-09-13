// 单一职责：在指定容器内创建 <canvas> 并获取 WebGL 上下文
// 层级：render/canvas（仅处理 Canvas/WebGL 创建，不触碰业务或 Spine）

/**
 * 在 mountEl 内创建 <canvas>，获取 WebGL2 或回退 WebGL 上下文。
 * 返回 { canvas, gl }；若无法创建上下文则抛错。
 * 仅在渲染层集中创建上下文，符合 AGENTS.md 6.1 的规范。
 * @param {HTMLElement} mountEl 容器元素（建议样式 position: relative）
 * @returns {{ canvas: HTMLCanvasElement, gl: WebGL2RenderingContext | WebGLRenderingContext }}
 */
export function createCanvas(mountEl) {
  if (!mountEl || typeof mountEl.appendChild !== 'function') {
    throw new Error('createCanvas: mountEl 无效，必须是可挂载的 DOM 元素')
  }

  const canvas = document.createElement('canvas')
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('createCanvas: 创建的元素不是 HTMLCanvasElement')
  }

  // 推荐的 WebGL 上下文配置（保守、安全，适配大多数环境）
  // 注意：DPR 与尺寸管理交由 viewport 管理；此处仅负责上下文创建。
  const contextConfig = {
    alpha: true,
    antialias: true,
    depth: true,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance'
  }

  // 确保定位：left/top 将在布局函数内设置
  canvas.style.position = 'absolute'
  canvas.style.left = '0px'
  canvas.style.top = '0px'
  canvas.style.display = 'block'

  mountEl.appendChild(canvas)

  const gl =
    canvas.getContext('webgl2', contextConfig) ||
    canvas.getContext('webgl', contextConfig)

  if (!gl) {
    mountEl.removeChild(canvas)
    throw new Error('createCanvas: 无法创建 WebGL 上下文（webgl2/webgl 均失败）')
  }

  return { canvas, gl }
}

/* 手动验证清单（最小）
1) 传入一个已挂载到文档的 div：返回的 canvas 被插入且 position:absolute。
2) 在常见浏览器（Chromium/Firefox）可以获取 gl（webgl2 优先，否则 webgl）。
3) 强制关闭 WebGL（如浏览器模拟）时，函数抛出明确错误并移除已插入的 canvas。
*/

