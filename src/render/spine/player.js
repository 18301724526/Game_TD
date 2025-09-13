// src/render/spine/player.js
// 职责：对官方 AnimationState 的薄封装，统一 play/queue/setMix/update
export class SpinePlayer {
  constructor({ skeleton, premultipliedAlpha = true }) {
    if (typeof spine === 'undefined') {
      throw new Error('spine global not found. Ensure spine-core.js & spine-webgl.js are loaded')
    }
    if (!skeleton) throw new Error('SpinePlayer requires a skeleton')

    this.skeleton = skeleton
    this.premultipliedAlpha = premultipliedAlpha
    this.stateData = new spine.AnimationStateData(skeleton.data)
    this.state = new spine.AnimationState(this.stateData)

    // 事件监听派发（仅封装 AnimationState 的 event 回调）
    this._eventHandlers = new Set()
    this.state.addListener({
      event: (entry, event) => {
        const handlers = Array.from(this._eventHandlers)
        for (const h of handlers) {
          try { h(entry, event) } catch (e) { /* swallow */ }
        }
      }
    })
  }

  setMix(from, to, duration) { this.stateData.setMix(from, to, duration) }
  play(anim, loop = false)   { this.state.setAnimation(0, anim, loop) }
  queue(anim, delay = 0)     { this.state.addAnimation(0, anim, false, delay) }

  update(dt) {
    this.state.update(dt)
    this.state.apply(this.skeleton)
    this.skeleton.updateWorldTransform()
  }

  /**
   * 订阅动画事件（Spine Event Timeline）。返回取消订阅函数。
   * handler(entry, event)
   */
  onEvent(handler) {
    if (typeof handler !== 'function') return () => {}
    this._eventHandlers.add(handler)
    return () => this._eventHandlers.delete(handler)
  }
}
