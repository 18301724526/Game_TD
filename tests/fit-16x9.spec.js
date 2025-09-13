import { fitCanvas } from '../src/render/canvas/fit-16x9.js'

describe('render/canvas: fit-16x9', () => {
  beforeEach(() => {
    globalThis.HTMLCanvasElement = class { constructor(){ this.width=0; this.height=0; this.style={} } }
  })
  afterEach(() => { delete globalThis.HTMLCanvasElement })

  it('sets pixel size and positions canvas centered (wide container)', () => {
    const canvas = new HTMLCanvasElement()
    const container = { clientWidth: 1600, clientHeight: 800 }
    fitCanvas(canvas, container)
    expect(canvas.height).toBe(800)
    expect(canvas.width).toBe(Math.round(800 * 16 / 9))
    expect(Number.parseInt(canvas.style.left)).toBeGreaterThan(0)
    expect(canvas.style.top).toBe('0px')
  })

  it('handles tall container', () => {
    const canvas = new HTMLCanvasElement()
    const container = { clientWidth: 900, clientHeight: 1200 }
    fitCanvas(canvas, container)
    expect(canvas.width).toBe(900)
    expect(canvas.height).toBe(Math.round(900 / (16/9)))
    expect(Number.parseInt(canvas.style.top)).toBeGreaterThan(0)
    expect(canvas.style.left).toBe('0px')
  })
})
