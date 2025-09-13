import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createFrameLoop } from '../src/integration/stage/render-loop.js'

describe('stage/render-loop', () => {
  let backupRAF, backupCancel, backupPerf, calls
  beforeEach(() => {
    calls = { raf: 0, cancel: 0 }
    backupRAF = globalThis.requestAnimationFrame
    backupCancel = globalThis.cancelAnimationFrame
    backupPerf = globalThis.performance
    globalThis.requestAnimationFrame = (fn) => { calls.raf++; return 42 }
    globalThis.cancelAnimationFrame = (id) => { calls.cancel++; expect(id).toBe(42) }
    globalThis.performance = { now: () => 0 }
  })
  afterEach(() => {
    globalThis.requestAnimationFrame = backupRAF
    globalThis.cancelAnimationFrame = backupCancel
    globalThis.performance = backupPerf
  })

  it('start schedules a frame and stop cancels it', () => {
    const gl = { viewport(){}, clearColor(){}, clear(){}, COLOR_BUFFER_BIT: 0x4000 }
    const canvas = { width: 100, height: 100 }
    const actors = []
    const after = []
    const loop = createFrameLoop({ gl, canvas, batcher: {}, shader: {}, mvp: {}, actors, afterFrame: after, drawOnce: () => {}, alphaModeGetter: ()=>'premultiplied' })
    loop.start()
    expect(calls.raf).toBe(1)
    loop.stop()
    expect(calls.cancel).toBe(1)
  })
})

