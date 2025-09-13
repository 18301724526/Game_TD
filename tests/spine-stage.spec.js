import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mocks for dependencies used by spine-stage
const calls = { fit: [], fetch: [], player: { play: [], update: 0 }, draw: 0, disposeRenderer: 0, center: 0, raf: [] }

vi.mock('../src/render/canvas/create-canvas.js', () => ({
  createCanvas: (mountEl) => {
    const canvas = {
      width: 0,
      height: 0,
      style: {},
      parentNode: { removed: false, removeChild: () => { canvas.parentNode.removed = true } },
    }
    const gl = {
      viewport(){}, clearColor(){}, clear(){},
      COLOR_BUFFER_BIT: 0x4000,
    }
    mountEl.appendChild && mountEl.appendChild(canvas)
    return { canvas, gl }
  }
}))

vi.mock('../src/render/canvas/fit-fixed-16x9.js', () => ({
  fitCanvasFixed16x9: (canvas, mount, opts) => {
    // set fixed resolution as in production
    canvas.width = (opts && opts.baseW) || 1920
    canvas.height = (opts && opts.baseH) || 1080
    calls.fit.push([canvas.width, canvas.height])
  }
}))

vi.mock('../src/render/spine/loader.js', () => ({
  fetchSkeleton: async (gl, atlasUrl, jsonUrl) => {
    calls.fetch.push([atlasUrl, jsonUrl])
    return { skeleton: { data: { animations: [{ name: 'idle' }] } } }
  },
  release: (atlasUrl, jsonUrl) => { calls.fetch.push(['release', atlasUrl, jsonUrl]) }
}))

vi.mock('../src/render/spine/player.js', () => ({
  SpinePlayer: class { constructor({ skeleton }){ this.skeleton = skeleton } play(name, loop){ calls.player.play.push([name, loop]) } update(dt){ calls.player.update += dt } }
}))

vi.mock('../src/render/spine/renderer.js', () => ({
  createRenderer: (gl) => ({ batcher: { dispose(){ calls.disposeRenderer++ } }, mvp: { ortho2d(){} } }),
  drawOnce: () => { calls.draw++ },
  disposeRenderer: (b) => { if (b && b.dispose) b.dispose() }
}))

vi.mock('../src/integration/place-at-center.js', () => ({
  centerSkeleton: (skeleton, w, h) => { calls.center++ }
}))

import { createStage } from '../src/integration/spine-stage.js'

describe('integration/spine-stage', () => {
  let backupPerf, backupRAF, backupCancel
  beforeEach(() => {
    // predictable timers
    backupPerf = globalThis.performance
    backupRAF = globalThis.requestAnimationFrame
    backupCancel = globalThis.cancelAnimationFrame
    let t = 0
    globalThis.performance = { now: () => (t += 16.67) }
    globalThis.requestAnimationFrame = (fn) => { calls.raf.push('schedule'); return (calls.raf.length) }
    globalThis.cancelAnimationFrame = (id) => { calls.raf.push(['cancel', id]) }
  })
  afterEach(() => {
    globalThis.performance = backupPerf
    globalThis.requestAnimationFrame = backupRAF
    globalThis.cancelAnimationFrame = backupCancel
    // reset calls
    calls.fit.length = 0
    calls.fetch.length = 0
    calls.player.play.length = 0
    calls.player.update = 0
    calls.draw = 0
    calls.disposeRenderer = 0
    calls.center = 0
    calls.raf.length = 0
  })

  it('creates stage, derives atlas url and starts/stops', async () => {
    const levelConfig = { spineJson: 'assets/map/1-1/skeleton.json?v=1#abc' }
    const mount = { appendChild(){} }
    const stage = await createStage(levelConfig, mount)

    // deriveAtlasUrl: .json -> .atlas, strip query/hash
    const [atlasUrl, jsonUrl] = calls.fetch[0]
    expect(atlasUrl).toBe('assets/map/1-1/skeleton.atlas')
    expect(jsonUrl).toBe('assets/map/1-1/skeleton.json?v=1#abc')

    // fit called两次：创建后一次 + resize() 内一次
    expect(calls.fit.length).toBe(2)
    expect(calls.center).toBe(1)

    // auto play first animation in loop
    expect(calls.player.play[0]).toEqual(['idle', true])

    // start schedules a frame
    stage.start()
    expect(calls.raf[0]).toBe('schedule')

    stage.stop()
    // dispose should release and dispose renderer and remove canvas
    stage.dispose()
    const releaseCall = calls.fetch.find(a => a[0] === 'release')
    expect(releaseCall).toBeTruthy()
    expect(calls.disposeRenderer).toBe(1)
  })
})
