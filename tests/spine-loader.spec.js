import { fetchSkeleton, release, releaseAll } from '../src/render/spine/loader.js'

// Minimal fake WebGL context (only constants/methods we might touch in tests)
const fakeGl = { }

function makeSpine(validJson = true) {
  const stored = new Map()

  class AssetManager {
    constructor(gl) {
      this._gl = gl
      this._complete = true
    }
    loadTextureAtlas(url) {
      // A fake atlas with one page and disposable texture
      const atlas = { pages: [{ texture: { disposed: false, dispose() { this.disposed = true } } }] }
      stored.set(url, atlas)
    }
    loadText(url) {
      stored.set(url, validJson ? '{"a":1}' : 'not-json')
    }
    isLoadingComplete() { return this._complete }
    get(url) { return stored.get(url) }
  }

  class AtlasAttachmentLoader { constructor(atlas) { this.atlas = atlas } }
  class SkeletonJson { constructor(loader) { this.loader = loader } readSkeletonData(j) { return { _sd: j } } }
  class Skeleton { constructor(data) { this.data = data } }

  return {
    webgl: { AssetManager },
    AtlasAttachmentLoader,
    SkeletonJson,
    Skeleton,
  }
}

describe('render/spine/loader fetchSkeleton + cache + release', () => {
  let restore
  beforeEach(() => {
    globalThis.requestAnimationFrame = (fn) => { fn(); return 1 }
    restore = globalThis.spine
    globalThis.spine = makeSpine(true)
  })
  afterEach(() => {
    globalThis.spine = restore
    delete globalThis.requestAnimationFrame
    // ensure clean
    releaseAll()
  })

  it('loads atlas/json and returns skeleton; caches by url', async () => {
    const r1 = await fetchSkeleton(fakeGl, 'a.atlas', 'b.json')
    expect(r1.atlas).toBeTruthy()
    expect(r1.skeleton).toBeTruthy()
    const firstAtlas = r1.atlas
    const firstSkeleton = r1.skeleton

    const r2 = await fetchSkeleton(fakeGl, 'a.atlas', 'b.json')
    expect(r2.atlas).toBe(firstAtlas) // atlas reused from cache
    expect(r2.skeleton).not.toBe(firstSkeleton) // new instance created from cached skeletonData
  })

  it('release disposes textures and clears cache', async () => {
    const r = await fetchSkeleton(fakeGl, 'c.atlas', 'd.json')
    const page = r.atlas.pages[0]
    expect(page.texture.disposed).toBeFalsy()
    release('c.atlas', 'd.json')
    expect(page.texture.disposed).toBe(true)

    // second release is no-op
    release('c.atlas', 'd.json')
  })

  it('throws on invalid skeleton JSON', async () => {
    globalThis.spine = makeSpine(false)
    await expect(fetchSkeleton(fakeGl, 'e.atlas', 'f.json')).rejects.toThrow('Skeleton JSON parse error')
  })
})

