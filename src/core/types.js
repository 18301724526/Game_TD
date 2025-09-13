// src/core/types.js
// 事件名常量与事件 Payload 类型（JSDoc）。仅声明与导出常量，不做业务逻辑。

// 事件名常量（用于统一引用，避免魔法字符串）
export const EVT_BATTLE_HIT = 'BATTLE/HIT'
export const EVT_PLAYER_DEAD = 'PLAYER/DEAD'
export const EVT_PLAYER_HP_CHANGED = 'PLAYER/HP_CHANGED'
export const EVT_LEVEL_RESTART = 'LEVEL/RESTART'
export const EVT_PROJECTILE_SPAWN = 'BATTLE/PROJECTILE_SPAWN'
export const EVT_PROJECTILE_HIT = 'PROJECTILE/HIT'

// v2 事件常量（新增，不改动现有导出）
// 说明：为新的弹体/敌人桥接管线提供标准事件名，避免魔法字符串
export const EVT_PROJECTILE_SPAWN_V2 = 'PROJECTILE/SPAWN'
export const EVT_ENEMY_HP_CHANGED = 'ENEMY/HP_CHANGED'
export const EVT_ENEMY_DEAD = 'ENEMY/DEAD'

/**
 * @typedef {Object} BattleHitEvent
 * @property {string} attackerId
 * @property {string} targetId
 * @property {number} damage
 */

/**
 * @typedef {Object} PlayerDeadEvent
 * @property {string=} sourceId 可选：致死来源（敌人/陷阱等）
 */

/**
 * @typedef {Object} PlayerHpChangedEvent
 * @property {number} hp 当前血量
 * @property {number} maxHP 最大血量
 */

/**
 * @typedef {Object} LevelRestartEvent
 * 空对象，无字段
 */

export {}

/**
 * @typedef {Object} ProjectileSpawnEvent
 * @property {string} shooterId 发射者标识（如 'player'）
 * @property {string} arrowId 弹体/箭矢配置标识
 * @property {{x:number,y:number}} from 初始世界坐标
 * @property {{vx:number,vy:number}} velocity 单位方向向量（仅初速方向）
 * @property {number=} speed 可选：期望速度（单位/秒），供集成层决定是否使用
 * 注：目标移动不会影响已发射箭矢轨迹（不再纠偏）。
 */
