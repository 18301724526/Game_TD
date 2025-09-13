// src/integration/hero/hero-bridge.js
// 单一职责：缓存主角的视图坐标，供业务/引擎读取。

/** @type {{ x:number, y:number }} */
let _heroViewPos = { x: 0, y: 0 }

export function setHeroViewPos(x, y) {
  _heroViewPos = { x: Number(x) || 0, y: Number(y) || 0 }
}

export function getHeroViewPos() {
  return { ..._heroViewPos }
}

