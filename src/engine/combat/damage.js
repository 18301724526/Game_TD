// src/engine/combat/damage.js
// 纯函数：伤害结算，不依赖外部状态。

/**
 * 计算伤害并返回新血量与实际伤害
 * 规则：
 *  actual = max(0, floor(amount) - max(0, floor(resist)))
 *  newHp  = max(0, hp - actual)
 * @param {number} hp 当前血量
 * @param {number} amount 原始伤害
 * @param {number} [resist=0] 抵抗（可为负，按 0 处理下限）
 * @returns {{ hp: number, dealt: number }}
 */
export function applyDamage(hp, amount, resist = 0) {
  const amt = Math.floor(amount)
  const res = Math.max(0, Math.floor(resist))
  const actual = Math.max(0, amt - res)
  const newHp = Math.max(0, hp - actual)
  return { hp: newHp, dealt: actual }
}

/* 自检示例（手动验证思路）
1) applyDamage(100, 10, 3)  → { hp: 93, dealt: 7 }
2) applyDamage(5, 3.9, 10)  → { hp: 5,  dealt: 0 } // 3 - 10 => 0
3) applyDamage(2, 10, -5)   → { hp: 0,  dealt: 10 } // 抵抗下限为 0
*/

