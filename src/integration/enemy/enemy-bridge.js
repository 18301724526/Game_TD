// src/integration/enemy/enemy-bridge.js
// 单一职责：
// - 发布/读取敌人位置快照（业务/引擎使用，不暴露渲染对象）
// - 注册并调用敌人扣血逻辑（由 integration.enemy-manager 注入）

/** @type {Array<{id:string,x:number,y:number,r:number}>} */
let _snapshot = []

/** @type {null | ((id:string, dmg:number)=>void)} */
let _applyDamage = null

export function publishEnemiesSnapshot(list) {
  // 存储浅拷贝，避免共享可变对象
  _snapshot = Array.isArray(list)
    ? list.map(e => ({
        id: String(e.id),
        x: Number(e.x) || 0,
        y: Number(e.y) || 0,
        r: Number(e.r) || 0,
      }))
    : []
}

export function getEnemiesSnapshot() {
  return _snapshot.slice()
}

export function setEnemyDamageApplier(fn) {
  _applyDamage = typeof fn === 'function' ? fn : null
}

export function applyDamageToEnemy(id, dmg) {
  if (_applyDamage) _applyDamage(String(id), Number(dmg) || 0)
}
