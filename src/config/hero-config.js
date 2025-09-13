// src/config/hero-config.js
// 单一职责：加载/解析主角配置表（双表头：第1中文/第2英文，自第3行数据）并提供查询接口
import { loadCsv } from '../core/csv.js'

/**
 * 载入主角配置表，进行键名规范化与别名兼容
 * 必填键：id, name, defaultAnim, spineJson|spinejson, x, y
 * 选填及别名：hp|health, attack|char_attack, attackInterval|atkinterval, attackRange|atkrange, shootBone, arrowId
 * @param {string} url 相对路径，例如 './config/主角配置表.csv'
 * @returns {Promise<ReturnType<typeof normalizeHeroRow>[]>}
 */
export async function loadHeroes(url) {
  const rows = await loadCsv(url)
  return rows.map(normalizeHeroRow).filter(Boolean)
}

/**
 * 根据 id 查找主角配置
 * @param {ReturnType<typeof normalizeHeroRow>[]} heroes
 * @param {string} id
 */
export function getHeroById(heroes, id) {
  const idStr = String(id)
  return heroes.find(h => h.id === idStr)
}

/**
 * 返回第一个主角配置（若存在）
 * @param {ReturnType<typeof normalizeHeroRow>[]} heroes
 */
export function getFirstHero(heroes) {
  return heroes.length > 0 ? heroes[0] : undefined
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

function normalizeHeroRow(r) {
  const row = normalizeKeys(r)
  // 取值 + 别名归一
  const id = val(row, 'id')
  const name = val(row, 'name')
  const defaultAnim = val(row, 'defaultanim')
  const spineJson = val(row, 'spinejson') || val(row, 'spineJson') // 兼容旧名
  const x = num(row, 'x')
  const y = num(row, 'y')
  const hp = num(row, ['hp', 'health'])
  const attack = num(row, ['attack', 'char_attack'])
  const attackInterval = num(row, ['attackinterval', 'atkinterval'])
  const attackRange = num(row, ['attackrange', 'atkrange'])
  const shootBone = val(row, 'shootbone')
  const arrowId = val(row, 'arrowid')

  const missing = []
  if (!id) missing.push('id')
  if (!name) missing.push('name')
  if (!defaultAnim) missing.push('defaultAnim')
  if (!spineJson) missing.push('spineJson')
  if (isNaN(x)) missing.push('x')
  if (isNaN(y)) missing.push('y')
  if (missing.length) {
    console.warn(`[hero-config] WARN: row missing keys: ${missing.join(', ')} (row keys: ${Object.keys(row).join(',')})`)
    return null
  }

  return { id: String(id), name: String(name), defaultAnim: String(defaultAnim), spineJson: String(spineJson), x, y, hp, attack, attackInterval, attackRange, shootBone: shootBone || '', arrowId: arrowId || '' }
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

/* 手动验证清单
1) CSV 表头支持中文+英文双行；第二行做表头；数据从第三行起
2) 别名 spinejson -> spineJson；hp/health, attack/char_attack, attackInterval/atkinterval, attackRange/atkrange
3) 缺少必填键时打印 WARN 并过滤该行
*/
