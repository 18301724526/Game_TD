// src/config/arrow-config.js
// 单一职责：加载/解析箭矢配置表（双表头：中文/英文，自第3行数据）并提供查询接口
import { loadCsv } from '../core/csv.js'

/**
 * 载入箭矢配置表。
 * 必填键（含别名）：
 * - id
 * - name
 * - spineJson|spinejson
 * - type
 * - speed
 * @param {string} url 相对路径，例如 './config/箭矢配置表.csv'
 */
export async function loadArrows(url) {
  const rows = await loadCsv(url)
  return rows.map(normalizeArrowRow).filter(Boolean)
}

/**
 * 根据 id 查找箭矢配置
 * @param {ReturnType<typeof normalizeArrowRow>[]} list
 * @param {string} id
 */
export function getArrowById(list, id) {
  const s = String(id)
  return list.find(a => a.id === s)
}

// —— 内部：规范化 ——
function normalizeKeys(r) {
  const out = {}
  for (const k in r) {
    if (!Object.prototype.hasOwnProperty.call(r, k)) continue
    out[String(k).trim().toLowerCase()] = r[k]
  }
  return out
}

function normalizeArrowRow(r) {
  const row = normalizeKeys(r)
  const id = val(row, 'id')
  const name = val(row, 'name')
  const spineJson = val(row, ['spinejson', 'spineJson'])
  const type = val(row, 'type')
  const speed = num(row, 'speed')

  const missing = []
  if (!id) missing.push('id')
  if (!name) missing.push('name')
  if (!spineJson) missing.push('spineJson')
  if (!type) missing.push('type')
  if (!Number.isFinite(speed)) missing.push('speed')
  if (missing.length) {
    console.warn(`[arrow-config] WARN: row missing keys: ${missing.join(', ')} (row keys: ${Object.keys(row).join(',')})`)
    return null
  }

  return { id: String(id), name: String(name), spineJson: String(spineJson), type: String(type), speed: Number(speed) }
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
1) 双表头读取第二行为英文表头，第三行起数据。
2) 缺失任意必填列将 WARN 并过滤该行。
*/

