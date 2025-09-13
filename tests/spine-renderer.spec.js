import { createRenderer, drawOnce, disposeRenderer } from '../src/render/spine/renderer.js'

describe('render/spine/renderer', () => {
  let restore
  beforeEach(() => {
    restore = globalThis.spine
    const calls = { shader: { bind:0, unbind:0, seti:[], setm:[] }, draw: 0, batch: [] }

    class PolygonBatcher { constructor(gl){ this.gl=gl } begin(shader){ calls.batch.push('begin') } end(){ calls.batch.push('end') } dispose(){ calls.batch.push('dispose') } }
    class ShaderCls { static newTwoColoredTextured(gl){ return new ShaderCls() } bind(){ calls.shader.bind++ } unbind(){ calls.shader.unbind++ } setUniformi(name, v){ calls.shader.seti.push([name,v]) } setUniform4x4f(name, v){ calls.shader.setm.push([name, v]) } }
    class Matrix4 { constructor(){ this.values=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1] } ortho2d(){ /* noop */ } }
    class SkeletonRenderer { constructor(gl){ this.gl=gl } draw(batcher, skeleton){ calls.draw++ } }

    globalThis.__spRendererCalls = calls
    globalThis.spine = { webgl: { PolygonBatcher, Shader: ShaderCls, Matrix4 }, webgl$Shader: ShaderCls, webgl$Matrix4: Matrix4, webgl$PolygonBatcher: PolygonBatcher, webgl$SkeletonRenderer: SkeletonRenderer }
    globalThis.spine.webgl.SkeletonRenderer = SkeletonRenderer
  })
  afterEach(() => { globalThis.spine = restore; delete globalThis.__spRendererCalls })

  it('creates renderer objects and draws once', () => {
    const gl = { enable(){}, blendFunc(){}, ONE: 1, ONE_MINUS_SRC_ALPHA: 2 }
    const { batcher, mvp } = createRenderer(gl)
    const skeleton = {}
    drawOnce(gl, batcher, mvp, skeleton)
    const c = globalThis.__spRendererCalls
    expect(c.shader.bind).toBe(1)
    expect(c.batch).toEqual(['begin','end'])
    expect(c.draw).toBe(1)
  })

  it('disposeRenderer calls batcher.dispose', () => {
    const gl = {}
    const { batcher } = createRenderer(gl)
    disposeRenderer(batcher)
    expect(globalThis.__spRendererCalls.batch).toContain('dispose')
  })
})

