import { measure16x9 } from '../src/core/viewport.js'

describe('core/viewport.measure16x9', () => {
  it('returns centered 16:9 region for wide container', () => {
    const { w, h, x, y } = measure16x9(2560, 1080)
    expect(w).toBe(1920)
    expect(h).toBe(1080)
    expect(x).toBe(320)
    expect(y).toBe(0)
  })
  it('returns centered 16:9 region for tall container', () => {
    const { w, h, x, y } = measure16x9(900, 1200)
    expect(w).toBe(900)
    expect(h).toBe(506) // 900 * 9 / 16 rounded
    expect(x).toBe(0)
    expect(y).toBe(Math.floor((1200 - 506) / 2))
  })
  it('guards invalid inputs', () => {
    expect(measure16x9(-1, 100)).toEqual({ w:0,h:0,x:0,y:0 })
    expect(measure16x9(100, NaN)).toEqual({ w:0,h:0,x:0,y:0 })
  })
})

