// src/integration/level-loader.js
// 单一职责：从配置表加载并解析关卡配置（适配层，不触碰渲染节点）
import { loadCsv } from '../core/csv.js'

/**
 * 读取 ./config/地图配置表.csv，按关卡ID 查找并返回 LevelConfig（相对路径）
 * @param {string|number} levelId
 * @returns {Promise<import('../engine/interfaces/level-config.js').LevelConfig>}
 */
export async function getLevelConfig(levelId) {
  const rows = await loadCsv('./config/地图配置表.csv')
  const idStr = String(levelId)

  // 规范化键：trim + lowerCase
  const normRows = rows.map(r => {
    const out = {}
    for (const k in r) {
      if (!Object.prototype.hasOwnProperty.call(r, k)) continue
      out[String(k).trim().toLowerCase()] = r[k]
    }
    return out
  })

  const hasMapIdCol = normRows.some(r => 'mapid' in r)
  const hasMapSpineCol = normRows.some(r => 'mapspinejson' in r)
  if (!hasMapIdCol || !hasMapSpineCol) {
    const sampleKeys = normRows[0] ? Object.keys(normRows[0]).join(',') : '(empty)'
    throw new Error(`地图配置表缺少必须列: ${!hasMapIdCol ? 'mapid ' : ''}${!hasMapSpineCol ? 'mapspinejson ' : ''}(现有列: ${sampleKeys})`)
  }

  const row = normRows.find(r => r && r.mapid != null && String(r.mapid).trim() === idStr)
  if (!row) throw new Error(`Level not found in CSV by mapid: ${idStr}`)

  const spineJson = row.mapspinejson != null ? String(row.mapspinejson).trim() : ''
  if (!spineJson) throw new Error(`Missing mapspinejson for mapid=${idStr}`)
  return { id: row.mapid, spineJson }
}

