// src/integration/spine-stage.js
// 职责：
// - 创建画布与渲染器
// - 加载关卡 Spine 资源作为一个 actor
// - 对外暴露：worldToView(wx,wy)、addActor({skeleton,player,z,tag?})、loadSpine(jsonUrl)、createPlayer(skeleton)
// - 启动 rAF 渲染循环（按 z 排序绘制），保持与现有渲染循环兼容

import { createCanvas } from '../render/canvas/create-canvas.js'
import { fitCanvasFixed16x9 } from '../render/canvas/fit-fixed-16x9.js'
import { fetchSkeleton, releaseAll, release } from '../render/spine/loader.js'
import { SpinePlayer } from '../render/spine/player.js'
import { createRenderer, drawOnce, disposeRenderer } from '../render/spine/renderer.js'
import { centerSkeleton } from './place-at-center.js'
import { deriveAtlasUrl, deriveAtlasCandidates, detectAlphaModeFromAtlas } from './stage/spine-helpers.js'
import { createOverlayHelpers } from './stage/overlay-helpers.js'
import { createFrameLoop } from './stage/render-loop.js'

/**
 * @param {{ spineJson: string }} levelConfig
 * @param {HTMLElement} mountEl
 */
export async function createStage(levelConfig, mountEl) {
  // 1) 画布 + GL
  const { canvas, gl } = createCanvas(mountEl)
  // 固定 1920x1080 基准视口，随容器缩放保持 16:9
  fitCanvasFixed16x9(canvas, mountEl, { baseW: 1920, baseH: 1080 })

  const overlay = createOverlayHelpers(canvas, mountEl)
  const ensureOverlayRoot = overlay.ensureOverlayRoot

  // 2) 加载 Spine 资源
  const jsonUrl = String(levelConfig.spineJson).trim()
  const atlasUrl = deriveAtlasUrl(jsonUrl)
  const { atlas, skeleton } = await fetchSkeleton(gl, atlasUrl, jsonUrl)
  const loadedAtlasUrl = atlasUrl
  const loadedJsonUrl = jsonUrl

  // 3) 播放器 + 渲染器
  const player = new SpinePlayer({ skeleton })
  const { batcher, shader, mvp } = createRenderer(gl)

  // alpha 混合模式（默认按 atlas pages 的 pma 检测；可运行时覆盖）
  let alphaMode = detectAlphaModeFromAtlas(atlas) || 'premultiplied'

  // actor 列表（z 升序）。z 可为 number 或函数返回 number；背景地图置底
  /** @type {{ skeleton: any, player?: any, z: number|(()=>number), tag?: string }[]} */
  const actors = []
  // 地图作为最底层，使用极小 z，确保后续角色永远绘制在其上方
  actors.push({ skeleton, player, z: -1000000, tag: 'map' })

  // 画布矩形缓存（含缩放）
  // 通过 overlay helpers 管理 rect 缓存

  // 4) 居中与自适应
  function resize() {
    // 仅对画布进行 CSS 等比缩放，内部像素分辨率固定 1920x1080
    fitCanvasFixed16x9(canvas, mountEl, { baseW: 1920, baseH: 1080 })
    // 正交投影：左下为 (0,0)，宽高为固定像素尺寸
    mvp.ortho2d(0, 0, canvas.width, canvas.height)
    // 首次绘制不缩放 Skeleton（保持 scale=1），仅做居中放置
    centerSkeleton(skeleton, canvas.width, canvas.height)
    // 标记画布矩形缓存失效
    overlay.markCanvasRectDirty()
  }
  resize()

  // 5) 自动挑选一个可用动画并循环播放
  const anims = (skeleton && skeleton.data && skeleton.data.animations) || []
  if (anims.length > 0 && anims[0] && anims[0].name) {
    player.play(anims[0].name, true)
  }

  /** @type {((dt:number)=>void)[]} */
  const afterFrame = []
  const loop = createFrameLoop({
    gl, canvas, batcher, shader, mvp, actors, afterFrame,
    drawOnce,
    alphaModeGetter: () => alphaMode
  })
  const start = () => loop.start()
  const stop = () => loop.stop()

  function dispose() {
    // 停止渲染循环
    stop()
    // 释放渲染 GPU 资源
    try { disposeRenderer(batcher, shader) } catch {}
    // 释放该 GL 上的所有 Spine 纹理/atlas（避免跨 GL 复用导致的贴图错乱）
    try { release(gl, loadedAtlasUrl, loadedJsonUrl) } catch {}
    try { releaseAll(gl) } catch {}
    // 从 DOM 移除画布，交给 GC 回收上下文
    try { if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas) } catch {}
  }

  // —— 对外接口 ——
  function worldToView(wx, wy) {
    // 世界原点 = 屏幕中心
    const x = (canvas.width >> 1) + Number(wx || 0)
    const y = (canvas.height >> 1) + Number(wy || 0)
    return { x, y }
  }

  /**
   * 添加 actor 参与渲染
   * @param {{ skeleton: any, player?: any, z?: number|(()=>number), tag?: string }} param0
   */
  function addActor({ skeleton, player, z = 0, tag }) {
    actors.push({ skeleton, player, z, tag })
  }

  /** 使用当前 GL 加载 Spine Skeleton */
  async function loadSpine(jsonUrlIn) {
    const jsonUrl2 = String(jsonUrlIn).trim()
    const candidates = deriveAtlasCandidates(jsonUrl2)
    let lastErr = null
    for (const atlasUrl2 of candidates) {
      try {
        const { atlas, skeleton } = await fetchSkeleton(gl, atlasUrl2, jsonUrl2)
        return { atlas, skeleton, _atlasUrl: atlasUrl2, _jsonUrl: jsonUrl2 }
      } catch (e) {
        lastErr = e
      }
    }
    throw lastErr || new Error('Failed to load spine resources')
  }

  /** 创建一个 SpinePlayer */
  function createPlayer(skeletonIn) {
    return new SpinePlayer({ skeleton: skeletonIn })
  }

  function setAlphaMode(mode) {
    alphaMode = mode === 'straight' ? 'straight' : 'premultiplied'
  }

  // ——— Overlay/坐标工具 ———
  /**
   * 读取骨骼世界坐标（y↑），返回舞台像素坐标
   * @param {any} skel
   * @param {string} boneName
   * @returns {{ x:number, y:number }|null}
   */
  function getBoneViewXY(skel, boneName) {
    if (!skel || typeof skel.findBone !== 'function') return null
    const b = skel.findBone(String(boneName))
    if (!b) return null
    return { x: Number(b.worldX) || 0, y: Number(b.worldY) || 0 }
  }

  const getCanvasRect = () => overlay.getCanvasRect()

  /**
   * 将舞台坐标(y↑)转换为 DOM 坐标（top/left，y↓）
   * @param {number|{x:number,y:number}} x
   * @param {number} [y]
   * @returns {{ left:number, top:number }}
   */
  const viewToCssTopLeft = (x, y) => overlay.viewToCssTopLeft(x, y)

  /**
   * 注册每帧回调（在绘制之后调用）
   * @param {(dt:number)=>void} fn
   * @returns {() => void} 取消函数
   */
  function onAfterFrame(fn) {
    if (typeof fn !== 'function') return () => {}
    afterFrame.push(fn)
    return () => {
      const i = afterFrame.indexOf(fn)
      if (i >= 0) afterFrame.splice(i, 1)
    }
  }

  // addTicker: 兼容命名
  const addTicker = onAfterFrame

  return {
    start,
    stop,
    resize,
    dispose,
    worldToView,
    addActor,
    loadSpine,
    createPlayer,
    setAlphaMode,
    get alphaMode() { return alphaMode },
    // overlay & helpers
    ensureOverlayRoot,
    getBoneViewXY,
    viewToCssTopLeft,
    onAfterFrame,
    addTicker,
    getCanvasRect
  }
}

// 工具已拆分到 ./stage/spine-helpers.js
