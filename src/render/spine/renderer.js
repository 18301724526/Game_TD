// src/render/spine/renderer.js
// 职责：创建渲染相关对象 + 提供 drawOnce(...) 单帧绘制

export function createRenderer(gl) {
  if (typeof spine === 'undefined') {
    throw new Error('spine global not found. Ensure spine-core.js & spine-webgl.js are loaded')
  }

  const batcher = new spine.webgl.PolygonBatcher(gl)
  const shader = spine.webgl.Shader.newTwoColoredTextured(gl)
  const mvp = new spine.webgl.Matrix4()
  return { batcher, shader, mvp }
}

/**
 * 在当前 GL 上把 skeleton 渲染出来（单帧）
 */
export function drawOnce(gl, batcher, shader, mvp, skeleton, premultipliedAlpha = true) {
  gl.enable(gl.BLEND)
  if (premultipliedAlpha) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

  const renderer = new spine.webgl.SkeletonRenderer(gl)
  renderer.premultipliedAlpha = premultipliedAlpha

  shader.bind()
  shader.setUniformi(spine.webgl.Shader.SAMPLER, 0)
  shader.setUniform4x4f(spine.webgl.Shader.MVP_MATRIX, mvp.values)

  batcher.begin(shader)
  renderer.draw(batcher, skeleton)
  batcher.end()

  shader.unbind()
}

/**
 * 释放渲染相关的 GPU 资源（当前仅 batcher）。
 * @param {any} batcher
 */
export function disposeRenderer(batcher, shader) {
  try {
    if (batcher && typeof batcher.dispose === 'function') batcher.dispose()
  } catch {}
  try {
    if (shader && typeof shader.dispose === 'function') shader.dispose()
  } catch {}
}
