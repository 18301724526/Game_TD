import { centerSkeleton } from '../src/integration/place-at-center.js'
import { scaleSkeletonToViewport } from '../src/integration/scale-to-viewport.js'

describe('integration: placement and scale helpers', () => {
  let restore
  beforeEach(() => {
    restore = globalThis.spine
    globalThis.spine = {
      Vector2: class { constructor(x=0,y=0){ this.x=x; this.y=y } }
    }
  })
  afterEach(() => { globalThis.spine = restore })

  it('centerSkeleton aligns origin bone to viewport center', () => {
    const skeleton = {
      x: 0, y: 0,
      findBone: (name) => name === 'origin' ? ({ localToWorld: (p) => { p.x = 10; p.y = 20 } }) : null,
      getRootBone: () => null,
      updateWorldTransform: () => {},
    }
    centerSkeleton(skeleton, 100, 100)
    // Move from (10,20) to (50,50): dx=40, dy=30
    expect(skeleton.x).toBe(40)
    expect(skeleton.y).toBe(30)
  })

  it('centerSkeleton falls back to direct centering on error', () => {
    const skeleton = {
      x: 1, y: 2,
      findBone: () => { throw new Error('boom') },
      getRootBone: () => null,
      updateWorldTransform: () => {},
    }
    // suppress console warn noise in test output
    const cw = console.warn; console.warn = () => {}
    centerSkeleton(skeleton, 200, 150)
    console.warn = cw
    expect(skeleton.x).toBe(100)
    expect(skeleton.y).toBe(75)
  })

  it('centerSkeleton uses root bone when origin not found', () => {
    const skeleton = {
      x: 5, y: 7,
      findBone: (name) => null,
      getRootBone: () => ({ localToWorld: (p) => { p.x = -20; p.y = 10 } }),
      updateWorldTransform: () => {},
    }
    centerSkeleton(skeleton, 100, 60)
    // move from (-20,10) to (50,30): dx=70, dy=20
    expect(skeleton.x).toBe(75)
    expect(skeleton.y).toBe(27)
  })

  it('scaleSkeletonToViewport computes contain and cover correctly', () => {
    const mkSkeleton = (scaleX=2, scaleY=2) => ({
      scaleX, scaleY,
      updateWorldTransform: () => {},
      getBounds: (offset, size) => { size.x = 200; size.y = 100 }, // measured after current scale
    })

    // After unscale: base size = 100x50
    const s1 = mkSkeleton(2,2)
    scaleSkeletonToViewport(s1, 300, 300, { mode: 'contain' }) // sW=3, sH=6 -> contain=3
    expect(s1.scaleX).toBeCloseTo(3)
    expect(s1.scaleY).toBeCloseTo(3)

    const s2 = mkSkeleton(2,2)
    scaleSkeletonToViewport(s2, 300, 300, { mode: 'cover' }) // cover=6
    expect(s2.scaleX).toBeCloseTo(6)
    expect(s2.scaleY).toBeCloseTo(6)
  })

  it('scaleSkeletonToViewport guards against zero size or viewport', () => {
    const s = { scaleX: 1, scaleY: 1, updateWorldTransform: () => {}, getBounds: (o, size) => { size.x = 0; size.y = 0 } }
    scaleSkeletonToViewport(s, 0, 0)
    expect(s.scaleX).toBe(1)
    expect(s.scaleY).toBe(1)
  })

  it('scaleSkeletonToViewport applies padding in contain mode', () => {
    const s = { scaleX: 1, scaleY: 1, updateWorldTransform: () => {}, getBounds: (o,size)=>{ size.x=100; size.y=50 } }
    // viewport 200x200, padding 10 -> avail 180x180 -> sW=1.8, sH=3.6 -> contain=1.8
    scaleSkeletonToViewport(s, 200, 200, { mode: 'contain', padding: 10 })
    expect(s.scaleX).toBeCloseTo(1.8)
    expect(s.scaleY).toBeCloseTo(1.8)
  })
})
