// src/integration/enemy/wave-scheduler.js
// 单一职责：根据关卡 KV（纵向）解析波次组，并提供统一关卡时钟推进以产生刷怪事件

/**
 * 从关卡键值映射解析波次组。
 * 允许键：emeN,numN,firstN,gapN（N=1..k）
 * @param {Record<string, string|number>} kv
 * @returns {{ enemyId: string, first: number, gap: number, num: number }[]}
 */
export function parseWaveGroups(kv) {
  const groups = []
  let n = 1
  while (true) {
    const eme = val(kv, `eme${n}`)
    const num = toNum(kv[`num${n}`])
    const first = toNum(kv[`first${n}`])
    const gap = toNum(kv[`gap${n}`])
    if (!eme && !Number.isFinite(num) && !Number.isFinite(first) && !Number.isFinite(gap)) break
    if (!eme || !Number.isFinite(num) || !Number.isFinite(first) || !Number.isFinite(gap)) {
      console.warn(`[wave] WARN: 组${n} 字段缺失，跳过 (eme${n},num${n},first${n},gap${n})`)
      n++
      continue
    }
    groups.push({ enemyId: eme, num, first, gap })
    n++
  }
  return groups
}

/**
 * 创建关卡时钟/调度器。update(dt) 返回需在该帧刷新的敌人ID数组（可为空）。
 * 多组并行推进，各自维护剩余数量与下次刷新的时间。
 * @param {{ enemyId: string, first: number, gap: number, num: number }[]} groups
 */
export function createWaveScheduler(groups) {
  const state = groups.map(g => ({ enemyId: g.enemyId, left: g.num, next: g.first }))
  let t = 0
  return {
    /**
     * 推进统一时钟。
     * @param {number} dt 秒
     * @returns {string[]} 本帧需刷新的敌人 id 列表
     */
    update(dt) {
      t += Math.max(0, dt || 0)
      const spawnIds = []
      for (let i = 0; i < state.length; i++) {
        const g = state[i]
        while (g.left > 0 && t >= g.next) {
          spawnIds.push(g.enemyId)
          g.left -= 1
          g.next += Math.max(0, groups[i].gap)
        }
      }
      return spawnIds
    },
    done() { return state.every(g => g.left <= 0) },
    now() { return t }
  }
}

function val(kv, key) {
  if (!kv) return ''
  const v = kv[key]
  return v == null ? '' : String(v).trim()
}

function toNum(v) {
  const n = Number(v)
  return Number.isFinite(n) ? n : NaN
}

/* 手动验证清单
1) 解析 eme1/num1/first1/gap1，多组并行。
2) update(dt) 在 t>=first 时产出首个，之后每 gap 一个，直至 num 用尽。
3) 非法/缺失字段打印 WARN 并跳过该组。
*/

