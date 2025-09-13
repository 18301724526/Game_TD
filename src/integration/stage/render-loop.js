// src/integration/stage/render-loop.js
// 单一职责：基于 rAF 的渲染循环封装

export function createFrameLoop({ gl, canvas, batcher, shader, mvp, actors, afterFrame, drawOnce, alphaModeGetter }) {
  let rafId = 0
  let last = (globalThis.performance && typeof performance.now === 'function') ? performance.now() : 0

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now

    for (let i = 0; i < actors.length; i++) {
      const a = actors[i]
      if (a.player && typeof a.player.update === 'function') a.player.update(dt)
    }

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    const getZ = (a) => {
      try {
        const z = typeof a.z === 'function' ? a.z() : a.z
        return Number.isFinite(z) ? z : 0
      } catch { return 0 }
    }
    actors.sort((a, b) => getZ(a) - getZ(b))
    const premultiplied = alphaModeGetter() === 'premultiplied'
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i]
      if (!a || !a.skeleton) continue
      drawOnce(gl, batcher, shader, mvp, a.skeleton, premultiplied)
    }

    for (let i = 0; i < afterFrame.length; i++) {
      try { afterFrame[i](dt) } catch {}
    }

    rafId = requestAnimationFrame(frame)
  }

  function start() {
    if (!rafId) {
      last = (globalThis.performance && typeof performance.now === 'function') ? performance.now() : 0
      rafId = requestAnimationFrame(frame)
    }
  }

  function stop() {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  return { start, stop }
}

