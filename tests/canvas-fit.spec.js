import { fitCanvasFixed16x9 } from '../src/render/canvas/fit-fixed-16x9.js'

describe('render/canvas: fit-fixed-16x9', () => {
  beforeEach(() => {
    // Minimal HTMLCanvasElement stub
    globalThis.HTMLCanvasElement = class {
      constructor(){ this.width=0; this.height=0; this.style={}; }
    }
  })
  afterEach(() => { delete globalThis.HTMLCanvasElement })

  it('sets fixed pixel resolution and centers with black bars', () => {
    const canvas = new HTMLCanvasElement()
    const container = { clientWidth: 2560, clientHeight: 1080 }
    fitCanvasFixed16x9(canvas, container, { baseW: 1920, baseH: 1080 })

    expect(canvas.width).toBe(1920)
    expect(canvas.height).toBe(1080)
    // container 2560x1080 -> scale by height (1.0), offsetX=(2560-1920)/2=320
    expect(canvas.style.width).toBe('1920px')
    expect(canvas.style.height).toBe('1080px')
    expect(canvas.style.left).toBe('320px')
    expect(canvas.style.top).toBe('0px')
  })

  it('handles narrow container and invisible container', () => {
    const canvas = new HTMLCanvasElement()
    const narrow = { clientWidth: 1280, clientHeight: 1440 }
    fitCanvasFixed16x9(canvas, narrow, { baseW: 1920, baseH: 1080 })
    // scale by width: 1280/1920 = 0.666.. => viewH = 720, vertical bars: (1440-720)/2=360
    expect(canvas.style.width).toBe('1280px')
    expect(canvas.style.height).toBe('720px')
    expect(canvas.style.left).toBe('0px')
    expect(canvas.style.top).toBe('360px')

    const hidden = { clientWidth: 0, clientHeight: 0 }
    fitCanvasFixed16x9(canvas, hidden, { baseW: 1920, baseH: 1080 })
    expect(canvas.style.width).toBe('0px')
    expect(canvas.style.height).toBe('0px')
  })
})

