import { SpinePlayer } from '../src/render/spine/player.js'

describe('render/spine/player wrapper', () => {
  let restore
  beforeEach(() => {
    restore = globalThis.spine
    const calls = { setMix: [], setAnimation: [], addAnimation: [], update: 0, apply: 0 }
    class AnimationStateData { constructor(data) { this.data = data } setMix(a,b,d){ calls.setMix.push([a,b,d]) } }
    class AnimationState { constructor(d){ this.d=d } setAnimation(track, anim, loop){ calls.setAnimation.push([track, anim, loop]) } addAnimation(track, anim, loop, delay){ calls.addAnimation.push([track, anim, loop, delay]) } update(dt){ calls.update += dt } apply(skel){ calls.apply++ } }
    globalThis.__spineCalls = calls
    globalThis.spine = { AnimationStateData, AnimationState }
  })
  afterEach(() => { globalThis.spine = restore; delete globalThis.__spineCalls })

  it('forwards setMix/play/queue/update correctly', () => {
    const skeleton = { data: { name: 'd' }, updateWorldTransform: () => {} }
    const p = new SpinePlayer({ skeleton })
    p.setMix('idle','run',0.2)
    p.play('idle', true)
    p.queue('run', 0.5)
    p.update(0.016)

    const c = globalThis.__spineCalls
    expect(c.setMix[0]).toEqual(['idle','run',0.2])
    expect(c.setAnimation[0]).toEqual([0,'idle',true])
    expect(c.addAnimation[0]).toEqual([0,'run',false,0.5])
    expect(c.update).toBeCloseTo(0.016)
    expect(c.apply).toBe(1)
  })
})

