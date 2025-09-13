// src/core/event-bus.js
// 极简事件总线：on/off/emit。仅处理同步回调，避免跨层直接耦合。

/** @typedef {(payload: any) => void} EventHandler */

// 使用 Map<string, Set<Function>>，去重且删除更高效
const handlers = new Map()

/**
 * 订阅事件
 * @param {string} eventName
 * @param {EventHandler} handler
 * @returns {() => void} 取消订阅函数
 */
export function on(eventName, handler) {
  let set = handlers.get(eventName)
  if (!set) {
    set = new Set()
    handlers.set(eventName, set)
  }
  set.add(handler)
  return () => off(eventName, handler)
}

/**
 * 取消订阅
 * @param {string} eventName
 * @param {EventHandler} handler
 */
export function off(eventName, handler) {
  const set = handlers.get(eventName)
  if (!set) return
  set.delete(handler)
  if (set.size === 0) handlers.delete(eventName)
}

/**
 * 触发事件（同步）
 * @param {string} eventName
 * @param {any} payload
 */
export function emit(eventName, payload) {
  const set = handlers.get(eventName)
  if (!set || set.size === 0) return
  // 复制一份，避免回调内 on/off 导致遍历异常
  const copy = Array.from(set)
  for (const fn of copy) {
    try { fn(payload) } catch (e) { console.warn('event-bus handler error', e) }
  }
}

/* 手动验证清单（可在控制台尝试）
const h = p => console.log('got', p)
const un = on('X', h)
emit('X', { a: 1 }) // → got { a: 1 }
un()
emit('X', { a: 2 }) // 无输出
*/
