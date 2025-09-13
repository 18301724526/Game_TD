// src/config/enemy-config.js
// 单一职责：加载/解析敌人配置表（双表头：第1中文/第2英文，自第3行数据），并提供查询接口
import { loadCsv } from '../core/csv.js'

/**
 * 载入敌人配置表，进行键名规范化与别名兼容
 * 必填键（含别名）：
 * - id
 * - name
 * - spineJson|spinejson
 * - health
 * - walkSpeed|walkspeed
 * - dmg
 * - attackCD|attackcd|attackCd
 * - attackRange
 * @param {string} url 相对路径，例如 './config/敌人配置表.csv'
 * @returns {Promise<ReturnType<typeof normalizeEnemyRow>[]>}
 */
export async function loadEnemies(url) {
  const rows = await loadCsv(url)
  return rows.map(normalizeEnemyRow).filter(Boolean)
}

/**
 * 根据 id 查找敌人配置
 * @param {ReturnType<typeof normalizeEnemyRow>[]} enemies
 * @param {string} id
 */
export function getEnemyById(enemies, id) {
  const idStr = String(id)
  return enemies.find(e => e.id === idStr)
}

// —— 内部：规范化行（表头宽松兼容）——
function normalizeKeys(r) {
  const out = {}
  for (const k in r) {
    if (!Object.prototype.hasOwnProperty.call(r, k)) continue
    const nk = String(k).trim().toLowerCase()
    out[nk] = r[k]
  }
  return out
}

function normalizeEnemyRow(r) {
  const row = normalizeKeys(r)
  const id = val(row, 'id')
  const name = val(row, 'name')
  const spineJson = val(row, ['spinejson', 'spineJson'])
  const health = num(row, 'health')
  const walkSpeed = num(row, ['walkspeed', 'walkSpeed'])
  const dmg = num(row, 'dmg')
  const attackCD = num(row, ['attackcd', 'attackCD', 'attackCd'])
  const attackRange = num(row, 'attackrange')

  const missing = []
  if (!id) missing.push('id')
  if (!name) missing.push('name')
  if (!spineJson) missing.push('spineJson')
  if (!Number.isFinite(health)) missing.push('health')
  if (!Number.isFinite(walkSpeed)) missing.push('walkSpeed')
  if (!Number.isFinite(dmg)) missing.push('dmg')
  if (!Number.isFinite(attackCD)) missing.push('attackCD')
  if (!Number.isFinite(attackRange)) missing.push('attackRange')
  if (missing.length) {
    console.warn(`[enemy-config] WARN: row missing keys: ${missing.join(', ')} (row keys: ${Object.keys(row).join(',')})`)
    return null
  }

  return {
    id: String(id),
    name: String(name),
    spineJson: String(spineJson),
    health: Number(health),
    walkSpeed: Number(walkSpeed),
    dmg: Number(dmg),
    attackCD: Number(attackCD),
    attackRange: Number(attackRange),
  }
}

function val(row, names) {
  const list = Array.isArray(names) ? names : [names]
  for (const n of list) {
    const key = String(n).toLowerCase()
    if (row[key] != null && String(row[key]).trim() !== '') return row[key]
  }
  return ''
}

function num(row, names) {
  const v = val(row, names)
  if (v === '') return NaN
  const n = Number(v)
  return Number.isFinite(n) ? n : NaN
}

/* 手动验证清单（最小）
1) 双表头 CSV 第二行为英文表头，第三行起为数据；字段别名按上方兼容。
2) 任一必填列缺失时 WARN 并过滤该行。
*/

