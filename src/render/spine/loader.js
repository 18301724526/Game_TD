// render/spine/loader.js
// 单一职责：基于官方 Spine 3.8 WebGL 运行时加载 atlas 与 skeleton
// 依赖：全局对象 spine（由 /public/runtime/spine-core.js 与 spine-webgl.js 注入）

/**
 * 使用官方 AssetManager 加载 Spine 资源，确保纹理被正确创建到 WebGL 上下文
 * AnimationState / Renderer / Batcher 由其他模块负责
 * @param {WebGLRenderingContext|WebGL2RenderingContext} gl
 * @param {string} atlasUrl 相对路径（无魔法路径）
 * @param {string} jsonUrl 相对路径（无魔法路径）
 * @returns {Promise<{ atlas: any, skeleton: any }>}
 */
// 每个 GL 上下文独立的缓存：避免在重建 GL 后复用旧纹理（会导致贴图错乱）
/** @type {WeakMap<WebGLRenderingContext|WebGL2RenderingContext, Map<string, { atlas:any, skeletonData:any }>>} */
const _glCaches = new WeakMap()

function getCacheFor(gl) {
  let m = _glCaches.get(gl)
  if (!m) { m = new Map(); _glCaches.set(gl, m) }
  return m
}

/**
 * 加载 Spine atlas+json 并创建 Skeleton（带可选缓存）。
 * 注意：缓存键基于 atlasUrl+jsonUrl，纹理绑定到传入 gl 的上下文。
 * @param {WebGLRenderingContext|WebGL2RenderingContext} gl
 * @param {string} atlasUrl
 * @param {string} jsonUrl
 * @param {{ useCache?: boolean }} [options]
 */
export async function fetchSkeleton(gl, atlasUrl, jsonUrl, options) {
  const useCache = options?.useCache !== false
  if (typeof spine === 'undefined') throw new Error('spine global not found. Ensure spine-core.js & spine-webgl.js are loaded')

  const cache = getCacheFor(gl)
  const key = `${atlasUrl}::${jsonUrl}`
  if (useCache && cache.has(key)) {
    const entry = cache.get(key)
    // 在相同 GL 上下文中，直接克隆 skeletonData 创建新 Skeleton 实例
    const skeleton = new spine.Skeleton(entry.skeletonData)
    return { atlas: entry.atlas, skeleton }
  }

  const am = new spine.webgl.AssetManager(gl)
  am.loadTextureAtlas(atlasUrl)
  am.loadText(jsonUrl)

  await waitAssetManager(am)

  const atlas = am.get(atlasUrl)
  if (!atlas) throw new Error('Failed to load atlas (null)')
  const jsonText = am.get(jsonUrl)
  if (!jsonText) throw new Error('Failed to load skeleton json (null)')

  let jsonData
  try {
    jsonData = JSON.parse(jsonText)
  } catch {
    throw new Error('Skeleton JSON parse error')
  }

  const atlasLoader = new spine.AtlasAttachmentLoader(atlas)
  const json = new spine.SkeletonJson(atlasLoader)
  const skeletonData = json.readSkeletonData(jsonData)
  const skeleton = new spine.Skeleton(skeletonData)

  if (useCache) cache.set(key, { atlas, skeletonData })

  return { atlas, skeleton }
}

function waitAssetManager(am) {
  return new Promise(resolve => {
    function tick() {
      if (am.isLoadingComplete()) resolve()
      else requestAnimationFrame(tick)
    }
    tick()
  })
}

/**
 * 释放指定资源（按 URL 键），会对 atlas 所有 page 的纹理执行 dispose。
 * @param {string} atlasUrl
 * @param {string} jsonUrl
 */
export function release(gl, atlasUrl, jsonUrl) {
  const cache = getCacheFor(gl)
  const key = `${atlasUrl}::${jsonUrl}`
  const entry = cache.get(key)
  if (!entry) return
  try {
    if (entry.atlas && Array.isArray(entry.atlas.pages)) {
      for (let i = 0; i < entry.atlas.pages.length; i++) {
        const page = entry.atlas.pages[i]
        if (page && page.texture && typeof page.texture.dispose === 'function') {
          page.texture.dispose()
        }
      }
    }
  } finally {
    cache.delete(key)
  }
}

/**
 * 释放所有缓存资源。
 */
export function releaseAll(gl) {
  // 若传入 gl，仅释放该上下文的资源；否则释放所有上下文资源
  if (gl) {
    const cache = getCacheFor(gl)
    for (const [key, entry] of cache) {
      try {
        if (entry.atlas && Array.isArray(entry.atlas.pages)) {
          for (let i = 0; i < entry.atlas.pages.length; i++) {
            const page = entry.atlas.pages[i]
            if (page && page.texture && typeof page.texture.dispose === 'function') {
              page.texture.dispose()
            }
          }
        }
      } finally { cache.delete(key) }
    }
  } else {
    for (const [, cache] of _glCaches) {
      for (const [key, entry] of cache) {
        try {
          if (entry.atlas && Array.isArray(entry.atlas.pages)) {
            for (let i = 0; i < entry.atlas.pages.length; i++) {
              const page = entry.atlas.pages[i]
              if (page && page.texture && typeof page.texture.dispose === 'function') {
                page.texture.dispose()
              }
            }
          }
        } finally { cache.delete(key) }
      }
    }
  }
}
