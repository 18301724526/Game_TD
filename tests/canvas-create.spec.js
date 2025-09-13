import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { createCanvas } from '../src/render/canvas/create-canvas.js'

describe('render/canvas: create-canvas', () => {
  let backupDoc, backupCtor
  beforeEach(() => {
    backupDoc = globalThis.document
    backupCtor = globalThis.HTMLCanvasElement

    class HTMLCanvasElementMock {
      constructor(){ this.style = {}; this._ctx = null }
      getContext(kind, cfg){ return this._ctx && this._ctx.kind === kind ? this._ctx.value : null }
    }
    globalThis.HTMLCanvasElement = HTMLCanvasElementMock
    globalThis.document = {
      createElement: (tag) => {
        if (tag !== 'canvas') throw new Error('unexpected tag')
        return new HTMLCanvasElementMock()
      }
    }
  })

  afterEach(() => {
    globalThis.document = backupDoc
    globalThis.HTMLCanvasElement = backupCtor
  })

  it('creates canvas and returns webgl2 or webgl context', () => {
    const mount = { appended: null, appendChild(el){ this.appended = el }, removeChild(){ this.appended = null } }
    const canvas = new HTMLCanvasElement()
    // prime createElement to return our prepared instance so we can attach a context
    document.createElement = () => canvas
    canvas._ctx = { kind: 'webgl2', value: { api: 'gl2' } }

    const { canvas: c, gl } = createCanvas(mount)
    expect(c).toBe(canvas)
    expect(gl.api).toBe('gl2')
    expect(canvas.style.position).toBe('absolute')
  })

  it('falls back to webgl and throws if none available', () => {
    const mount = { appended: null, removed: false, appendChild(el){ this.appended = el }, removeChild(){ this.removed = true } }
    const canvas = new HTMLCanvasElement()
    document.createElement = () => canvas
    // no context provided -> both attempts return null -> should throw and remove canvas
    expect(() => createCanvas(mount)).toThrow('无法创建 WebGL 上下文')
    expect(mount.removed).toBe(true)
  })
})

