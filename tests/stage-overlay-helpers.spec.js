import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createOverlayHelpers } from '../src/integration/stage/overlay-helpers.js'

describe('stage/overlay-helpers', () => {
  let backupDoc
  beforeEach(() => { backupDoc = globalThis.document })
  afterEach(() => { globalThis.document = backupDoc })

  it('viewToCssTopLeft maps stage coords to DOM coords', () => {
    const canvas = {
      width: 1920,
      height: 1080,
      getBoundingClientRect: () => ({ left: 100, top: 50, width: 960, height: 540 })
    }
    const overlayRect = { left: 100, top: 50 }
    const overlayEl = { style: {}, setAttribute(){}, getBoundingClientRect: () => ({ ...overlayRect }) }
    const mount = { appendChild(){} }
    globalThis.document = { createElement: () => overlayEl }

    const o = createOverlayHelpers(canvas, mount)
    // ensure root and cache rect
    o.ensureOverlayRoot()
    const css = o.viewToCssTopLeft({ x: 960, y: 270 })
    // scale 0.5; center maps to left = 0 + 960*0.5 = 480; top = 0 + (540 - 270*0.5) = 405
    expect(Math.round(css.left)).toBe(480)
    expect(Math.round(css.top)).toBe(405)
  })
})
