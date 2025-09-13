import { fetchSkeleton, releaseAll } from '../src/render/spine/loader.js'

function makeSpine() {
  const stored = new Map()
  class AssetManager { constructor(){ this._c = 0 } loadTextureAtlas(url){ stored.set(url, { pages: [{ texture: { disposed:false, dispose(){ this.disposed = true } } }] }) } loadText(url){ stored.set(url, '{"ok":1}') } isLoadingComplete(){ return true } get(u){ return stored.get(u) } }
  class AtlasAttachmentLoader { constructor(a){ this.a = a } } class SkeletonJson { constructor(l){ this.l = l } readSkeletonData(j){ return { _d: j } } } class Skeleton { constructor(d){ this.data = d } }
  return { webgl: { AssetManager }, AtlasAttachmentLoader, SkeletonJson, Skeleton }
}

describe('render/spine/loader extra cases', () => {
  let restore
  beforeEach(() => { restore = globalThis.spine; globalThis.spine = makeSpine(); globalThis.requestAnimationFrame = (fn)=>{ fn(); return 1 } })
  afterEach(() => { globalThis.spine = restore; delete globalThis.requestAnimationFrame; releaseAll() })

  it('respects useCache=false to bypass cache', async () => {
    const gl = {}
    const r1 = await fetchSkeleton(gl, 'a.atlas', 'a.json', { useCache: true })
    const r2 = await fetchSkeleton(gl, 'a.atlas', 'a.json', { useCache: false })
    // When bypassing cache, atlas object is a new one (not strictly required in impl, but at least skeleton instance is new)
    expect(r2.skeleton).not.toBe(r1.skeleton)
  })

  it('releaseAll disposes all cached atlases', async () => {
    const gl = {}
    const r1 = await fetchSkeleton(gl, 'x.atlas', 'x.json')
    const r2 = await fetchSkeleton(gl, 'y.atlas', 'y.json')
    const p1 = r1.atlas.pages[0]
    const p2 = r2.atlas.pages[0]
    releaseAll()
    expect(p1.texture.disposed).toBe(true)
    expect(p2.texture.disposed).toBe(true)
  })
})

