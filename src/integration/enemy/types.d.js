// src/integration/enemy/types.d.js
// 仅类型定义（JSDoc）供 IDE 与文档查阅

/**
 * @typedef {Object} Enemy
 * @property {string} id
 * @property {{ id:string, name:string, spineJson:string, health:number, walkSpeed:number, dmg:number, attackCD:number, attackRange:number }} cfg
 * @property {any} skeleton
 * @property {import('../../render/spine/player.js').SpinePlayer} player
 * @property {{ skeleton:any, player:any, z:number, tag?:string }} zHolder
 * @property {'walk'|'attack'|'idle'} state
 * @property {number} hp
 * @property {number} hpMax
 * @property {number} cooldown
 * @property {number|null} slotIndex
 * @property {number} spawnY
 * @property {{ hpBar:HTMLDivElement, hpFill:HTMLDivElement, nameEl:HTMLDivElement, hasHpBone:boolean, hasNameBone:boolean, hpMax:number }|null} overlay
 * @property {{ ax:number, ay:number, ox:number, oy:number }|null} anchor
 * @property {number} _vx
 * @property {number} _vy
 * @property {any} _bounds
 * @property {Array<() => void>} _cleanups
 */

